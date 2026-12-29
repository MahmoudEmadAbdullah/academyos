import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ABANDONED_AFTER_MS, ABANDONED_WINDOW_MS } from 'src/shared/constants';
import { Offer, OfferDocument } from 'src/domains/commerce/offers/schemas/offer.schema';
import { Order, OrderDocument } from 'src/domains/commerce/orders/schemas/order.schema';
import { StudentNudge, StudentNudgeDocument } from '../schemas/student-nudge.schema';
import { FindStudentContactsService, StudentContact } from './find-student-contacts.service';
import { NudgeKind, OfferScope, OrderStatus, PaymentProviderKey } from '@academyos/enums';

export interface AbandonedCheckout {
  order: string;
  code: string;
  platformAccount: string;
  contact: StudentContact;
  title: string;
  amountMinor: number;
  currency: string;
  couponCode: string | null;
  provider: PaymentProviderKey;
  createdAt: Date;
  expired: boolean;
  lastNudgeAt: Date | null;
}

export interface AbandonedSummary {
  count: number;
  amountMinor: number;
  recoveredCount: number;
  recoveredMinor: number;
  currency: string | null;
}

export interface AbandonedResult {
  summary: AbandonedSummary;
  checkouts: AbandonedCheckout[];
}

type Snapshot = Pick<Order['snapshot'], 'scope' | 'course' | 'courses'>;

const MAX_ROWS = 200;

@Injectable()
export class FindAbandonedCheckoutsService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Offer.name) private readonly offerModel: Model<OfferDocument>,
    @InjectModel(StudentNudge.name) private readonly nudgeModel: Model<StudentNudgeDocument>,
    private readonly findStudentContactsService: FindStudentContactsService,
  ) {}

  async execute(platformId: string): Promise<AbandonedResult> {
    const platform = new Types.ObjectId(platformId);
    const now = Date.now();
    const since = new Date(now - ABANDONED_WINDOW_MS);

    const pending = await this.orderModel
      .find({
        platform,
        status: OrderStatus.PENDING,
        createdAt: { $gte: since, $lte: new Date(now - ABANDONED_AFTER_MS) },
      })
      .sort({ createdAt: -1 })
      .limit(MAX_ROWS * 3)
      .select('code platformAccount offer snapshot provider expiresAt createdAt')
      .lean();

    const latest = new Map<string, (typeof pending)[number]>();
    for (const order of pending) {
      const key = `${String(order.platformAccount)}:${String(order.offer)}`;
      if (!latest.has(key)) latest.set(key, order);
    }

    const accounts = [...new Set([...latest.values()].map((order) => String(order.platformAccount)))];
    const settled = accounts.length
      ? await this.orderModel
          .find({
            platform,
            platformAccount: { $in: accounts.map((id) => new Types.ObjectId(id)) },
            status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_REVIEW] },
          })
          .select('platformAccount offer snapshot.scope snapshot.course snapshot.courses')
          .lean()
      : [];

    const settledOf = new Map<string, typeof settled>();
    for (const order of settled) {
      const key = String(order.platformAccount);
      if (!settledOf.has(key)) settledOf.set(key, []);
      settledOf.get(key)!.push(order);
    }

    const sellable = new Set(
      (
        await this.offerModel
          .find({ _id: { $in: [...latest.values()].map((order) => order.offer) }, platform, deleted: false, active: true })
          .select('_id')
          .lean()
      ).map((offer) => String(offer._id)),
    );

    const open = [...latest.values()]
      .filter((order) => order.expiresAt.getTime() > now || sellable.has(String(order.offer)))
      .filter(
        (order) =>
          !(settledOf.get(String(order.platformAccount)) ?? []).some(
            (done) => String(done.offer) === String(order.offer) || overlaps(done.snapshot, order.snapshot),
          ),
      )
      .slice(0, MAX_ROWS);

    const [contacts, nudges, recovered] = await Promise.all([
      this.findStudentContactsService.execute(
        platformId,
        open.map((order) => String(order.platformAccount)),
      ),
      this.nudgeModel.aggregate<{ _id: Types.ObjectId; at: Date }>([
        { $match: { platform, kind: NudgeKind.CHECKOUT, order: { $in: open.map((order) => order._id) } } },
        { $group: { _id: '$order', at: { $max: '$createdAt' } } },
      ]),
      this.recovered(platform, since),
    ]);
    const nudgedAt = new Map(nudges.map((row) => [String(row._id), row.at] as const));

    const checkouts = open
      .filter((order) => contacts.has(String(order.platformAccount)))
      .map((order) => ({
        order: String(order._id),
        code: order.code,
        platformAccount: String(order.platformAccount),
        contact: contacts.get(String(order.platformAccount))!,
        title: order.snapshot.courseTitle ? `${order.snapshot.title} — ${order.snapshot.courseTitle}` : order.snapshot.title,
        amountMinor: order.snapshot.amountMinor,
        currency: order.snapshot.currency,
        couponCode: order.snapshot.couponCode ?? null,
        provider: order.provider,
        createdAt: order.createdAt ?? new Date(0),
        expired: order.expiresAt.getTime() <= now,
        lastNudgeAt: nudgedAt.get(String(order._id)) ?? null,
      }));

    return {
      summary: {
        count: checkouts.length,
        amountMinor: checkouts.reduce((sum, row) => sum + row.amountMinor, 0),
        recoveredCount: recovered.count,
        recoveredMinor: recovered.amountMinor,
        currency: checkouts[0]?.currency ?? recovered.currency,
      },
      checkouts,
    };
  }

  private async recovered(
    platform: Types.ObjectId,
    since: Date,
  ): Promise<{ count: number; amountMinor: number; currency: string | null }> {
    const nudges = await this.nudgeModel
      .find({ platform, kind: NudgeKind.CHECKOUT, order: { $ne: null }, createdAt: { $gte: since } })
      .select('platformAccount order createdAt')
      .lean();
    if (!nudges.length) return { count: 0, amountMinor: 0, currency: null };

    const nudged = await this.orderModel
      .find({ _id: { $in: nudges.map((nudge) => nudge.order) }, platform })
      .select('offer')
      .lean();
    const offerOf = new Map(nudged.map((order) => [String(order._id), String(order.offer)]));

    const paid = await this.orderModel
      .find({
        platform,
        status: OrderStatus.PAID,
        paidAt: { $gte: since },
        platformAccount: { $in: [...new Set(nudges.map((nudge) => String(nudge.platformAccount)))].map((id) => new Types.ObjectId(id)) },
      })
      .select('platformAccount offer paidAt snapshot.amountMinor snapshot.currency')
      .lean();

    const counted = paid.filter((order) =>
      nudges.some(
        (nudge) =>
          String(nudge.platformAccount) === String(order.platformAccount) &&
          offerOf.get(String(nudge.order)) === String(order.offer) &&
          Boolean(order.paidAt && nudge.createdAt && order.paidAt > nudge.createdAt),
      ),
    );

    return {
      count: counted.length,
      amountMinor: counted.reduce((sum, order) => sum + order.snapshot.amountMinor, 0),
      currency: counted[0]?.snapshot.currency ?? null,
    };
  }
}

function overlaps(a: Snapshot, b: Snapshot): boolean {
  if (a.scope === OfferScope.ALL || b.scope === OfferScope.ALL) return true;
  const mine = new Set([a.course, ...(a.courses ?? [])].filter(Boolean).map(String));
  return [b.course, ...(b.courses ?? [])].filter(Boolean).some((course) => mine.has(String(course)));
}
