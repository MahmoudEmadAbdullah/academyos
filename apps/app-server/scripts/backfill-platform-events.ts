import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { COUNTED_EVENTS, EVENTS_TIMEZONE } from '../src/shared/constants/events-constants';
import { BusinessEvents, EventActorType, EventRecordType } from '@academyos/enums';

const APPLY = process.argv.includes('--apply');

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: EVENTS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

interface Backfill {
  type: BusinessEvents;
  platform: Types.ObjectId;
  occurredAt: Date;
  entity: { kind: string; id: string };
  actor: { kind: EventActorType; id: string | null } | null;
  dedupeKey: string;
  payload?: Record<string, unknown>;
}

const stats = new Map<string, { found: number; written: number }>();

async function record(event: Backfill): Promise<void> {
  const row = stats.get(event.type) ?? { found: 0, written: 0 };
  stats.set(event.type, row);
  row.found++;

  const events = mongoose.connection.collection('events');

  if (!APPLY) {
    if (!(await events.findOne({ dedupeKey: event.dedupeKey }, { projection: { _id: 1 } }))) row.written++;
    return;
  }

  try {
    await events.insertOne({
      recordType: EventRecordType.BUSINESS,
      type: event.type,
      version: 1,
      platform: event.platform,
      entity: event.entity,
      actor: event.actor,
      visitor: null,
      session: null,
      context: null,
      payload: { ...(event.payload ?? {}), backfilled: true },
      occurredAt: event.occurredAt,
      dedupeKey: event.dedupeKey,
      expiresAt: null,
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return;
    throw error;
  }

  row.written++;
  if (!COUNTED_EVENTS.has(event.type)) return;

  const amount = Number(event.payload?.amountMinor);
  const money = Number.isFinite(amount) ? amount : 0;
  const revenue =
    event.type === BusinessEvents.ORDER_PAID ? money : event.type === BusinessEvents.ORDER_REFUNDED ? -money : 0;
  const currency = typeof event.payload?.currency === 'string' ? event.payload.currency : null;

  await mongoose.connection.collection('platformdailystats').updateOne(
    { platform: event.platform, day: dayFormat.format(event.occurredAt) },
    {
      $inc: { [`counts.${event.type}`]: 1, ...(revenue ? { revenueMinor: revenue } : {}) },
      ...(revenue && currency ? { $set: { currency } } : {}),
    },
    { upsert: true },
  );
}

const student = (id: unknown) => ({ kind: EventActorType.STUDENT, id: String(id) });
const isDate = (value: unknown): value is Date => value instanceof Date && !Number.isNaN(value.getTime());

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);
  const db = mongoose.connection;

  for await (const course of db.collection('courses').find({})) {
    if (!course.platform) continue;
    const entity = { kind: 'course', id: String(course._id) };
    if (isDate(course.createdAt)) {
      await record({
        type: BusinessEvents.COURSE_CREATED,
        platform: course.platform,
        occurredAt: course.createdAt,
        entity,
        actor: course.createdBy ? { kind: EventActorType.STAFF, id: String(course.createdBy) } : null,
        dedupeKey: `course_created:${String(course._id)}`,
      });
    }
    if (isDate(course.publishedAt)) {
      await record({
        type: BusinessEvents.COURSE_PUBLISHED,
        platform: course.platform,
        occurredAt: course.publishedAt,
        entity,
        actor: null,
        dedupeKey: `course_published:${String(course._id)}`,
      });
    }
  }

  for await (const lesson of db.collection('lessons').find({})) {
    if (!lesson.platform || !isDate(lesson.createdAt)) continue;
    await record({
      type: BusinessEvents.LESSON_CREATED,
      platform: lesson.platform,
      occurredAt: lesson.createdAt,
      entity: { kind: 'lesson', id: String(lesson._id) },
      actor: null,
      dedupeKey: `lesson_created:${String(lesson._id)}`,
      payload: { course: String(lesson.course), kind: lesson.kind },
    });
  }

  for await (const account of db.collection('platformaccounts').find({})) {
    const at = isDate(account.joinedAt) ? account.joinedAt : account.createdAt;
    if (!account.platform || !isDate(at)) continue;
    await record({
      type: BusinessEvents.STUDENT_REGISTERED,
      platform: account.platform,
      occurredAt: at,
      entity: { kind: 'platform_account', id: String(account._id) },
      actor: student(account._id),
      dedupeKey: `student_registered:${String(account._id)}`,
    });
  }

  for await (const order of db.collection('orders').find({})) {
    if (!order.platform || !order.snapshot) continue;
    const entity = { kind: 'order', id: String(order._id) };
    const payload = {
      code: order.code,
      platformAccount: String(order.platformAccount),
      provider: order.provider ?? null,
      scope: order.snapshot.scope,
      course: order.snapshot.course ? String(order.snapshot.course) : null,
      amountMinor: order.snapshot.amountMinor,
      currency: order.snapshot.currency,
    };

    if (isDate(order.createdAt)) {
      await record({
        type: BusinessEvents.ORDER_CREATED,
        platform: order.platform,
        occurredAt: order.createdAt,
        entity,
        actor: student(order.platformAccount),
        dedupeKey: `order_created:${String(order._id)}`,
        payload,
      });
    }

    if (isDate(order.paidAt)) {
      await record({
        type: BusinessEvents.ORDER_PAID,
        platform: order.platform,
        occurredAt: order.paidAt,
        entity,
        actor: { kind: EventActorType.SYSTEM, id: null },
        dedupeKey: `order_paid:${String(order._id)}`,
        payload,
      });
    }

    const refund = (order.events ?? []).find((row: { kind?: string }) => row.kind === 'refunded');
    if (refund && isDate(refund.at) && isDate(order.paidAt)) {
      await record({
        type: BusinessEvents.ORDER_REFUNDED,
        platform: order.platform,
        occurredAt: refund.at,
        entity,
        actor: refund.by ? { kind: EventActorType.STAFF, id: String(refund.by) } : null,
        dedupeKey: `order_refunded:${String(order._id)}`,
        payload,
      });
    }
  }

  for await (const entitlement of db.collection('entitlements').find({ platformAccount: { $ne: null } })) {
    const at = isDate(entitlement.startsAt) ? entitlement.startsAt : entitlement.createdAt;
    if (!entitlement.platform || !isDate(at)) continue;
    const source = entitlement.source === 'purchase' ? 'purchase' : 'grant';
    await record({
      type: BusinessEvents.ENROLLMENT_GRANTED,
      platform: entitlement.platform,
      occurredAt: at,
      entity: { kind: 'platform_account', id: String(entitlement.platformAccount) },
      actor: entitlement.grantedBy
        ? { kind: EventActorType.STAFF, id: String(entitlement.grantedBy) }
        : student(entitlement.platformAccount),
      dedupeKey: `enrollment_granted:${source}:${String(entitlement.platformAccount)}:${String(entitlement._id)}`,
      payload: {
        source,
        scope: entitlement.scope ?? null,
        course: entitlement.course ? String(entitlement.course) : null,
      },
    });
  }

  for await (const progress of db.collection('lessonprogresses').find({})) {
    if (!progress.platform) continue;
    const base = {
      platform: progress.platform as Types.ObjectId,
      entity: { kind: 'lesson', id: String(progress.lesson) },
      actor: student(progress.platformAccount),
      payload: { course: String(progress.course) },
    };
    const key = `${String(progress.platformAccount)}:${String(progress.lesson)}`;

    if (isDate(progress.createdAt)) {
      await record({
        ...base,
        type: BusinessEvents.LESSON_STARTED,
        occurredAt: progress.createdAt,
        dedupeKey: `lesson_started:${key}`,
      });
    }
    if (isDate(progress.completedAt)) {
      await record({
        ...base,
        type: BusinessEvents.LESSON_COMPLETED,
        occurredAt: progress.completedAt,
        dedupeKey: `lesson_completed:${key}`,
      });
    }
  }

  for await (const certificate of db.collection('certificates').find({})) {
    if (!certificate.platform || !isDate(certificate.issuedAt)) continue;
    await record({
      type: BusinessEvents.CERTIFICATE_ISSUED,
      platform: certificate.platform,
      occurredAt: certificate.issuedAt,
      entity: { kind: 'certificate', id: String(certificate._id) },
      actor: student(certificate.platformAccount),
      dedupeKey: `certificate_issued:${String(certificate._id)}`,
      payload: { course: String(certificate.course) },
    });
  }

  console.log(APPLY ? '\nاتكتب:' : '\nمعاينة — مفيش حاجة اتكتبت. للكتابة: npm run events:backfill -- --apply');
  console.log(`${'الحدث'.padEnd(24)} ${'في الجداول'.padStart(10)} ${APPLY ? 'اتكتب' : 'هيتكتب'}`);
  for (const [type, row] of stats) {
    console.log(`${type.padEnd(24)} ${String(row.found).padStart(10)} ${String(row.written).padStart(6)}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
