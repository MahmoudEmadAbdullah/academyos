import { redirect } from 'next/navigation';
import { getMyCertificates } from '@/lib/certificates';
import { getMyOrders } from '@/lib/commerce';
import { getMyCourses } from '@/lib/courses';
import { examPhase, getMyExams } from '@/lib/exams';
import { getMyPractice } from '@/lib/practice';
import { ACCOUNT_PHONE_SLUG } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { requestOrigin } from '@/lib/host';
import { getMyProfileShare } from '@/lib/profile';
import { getMyGuardian } from '@/lib/guardian';
import { SCHEDULE_SLUG, sessionState } from '@/lib/schedule-types';
import { getMySchedule } from '@/lib/schedule';
import { getMyStudentCard } from '@/lib/student-card';
import { getMySubscriptions, type MySubscription } from '@/lib/subscriptions';
import { EXAMS_SLUG, ORDERS_SLUG, PRACTICE_SLUG } from '@/lib/routes';

type Student = Awaited<ReturnType<typeof readStudent>>;

export const RECENT_ORDERS = 3;

export async function loadAccountView(pending: Promise<Student>, query: { e?: string; joined?: string; ge?: string; gs?: string }) {
  const soon = new Date();
  const [student, courses, orders, certificates, exams, practice, { m, f, locale }, share, origin, guardian, schedule, card, subscriptions] = await Promise.all([
    pending,
    getMyCourses(),
    getMyOrders(),
    getMyCertificates(),
    getMyExams(),
    getMyPractice(),
    getI18n(),
    getMyProfileShare(),
    requestOrigin(),
    getMyGuardian(),
    getMySchedule(new Date(soon.getTime() - 3 * 3_600_000), new Date(soon.getTime() + 7 * 86_400_000)),
    getMyStudentCard(),
    getMySubscriptions(),
  ]);
  if (!student) redirect('/account/login');
  if (!student.phone) redirect(ACCOUNT_PHONE_SLUG);

  const openExams = exams.filter((exam) => ['OPEN', 'TAKING'].includes(examPhase(exam))).length;
  const waiting = orders.filter((order) => ['PENDING', 'AWAITING_REVIEW', 'REJECTED'].includes(order.status));
  const usable = practice && (practice.available || practice.today) ? practice : null;
  const renewSoon = subscriptions.filter((row) => row.state === 'active' && row.accessUntil && new Date(row.accessUntil).getTime() - Date.now() < 3 * 86_400_000);
  const behind = subscriptions.filter((row) => row.state === 'overdue' || row.state === 'grace');

  return {
    focus: {
      next: upNext(schedule, m, locale),
      subscriptions: subscriptions
        .filter((row) => row.state !== 'ended' || (row.accessUntil && Date.now() - new Date(row.accessUntil).getTime() < 30 * 86_400_000))
        .map((row) => ({
          id: row._id,
          title: row.title,
          state: row.state,
          stateLabel: m.account.subs.state[row.state],
          access: subscriptionAccess(row, m, f),
          due: row.dueMinor > 0 ? m.account.subs.due(f.money(row.dueMinor, row.currency)) : null,
          renewHref: row.renewCourse && (row.state === 'ended' || renewSoon.includes(row)) ? `/courses/${encodeURIComponent(row.renewCourse)}` : null,
        })),
      card: card ? { ...card, name: student.displayName ?? student.fullname } : null,
      tasks: [
        ...(openExams ? [{ key: 'exams', title: m.account.focus.exams(openExams), hint: m.account.focus.examsHint, href: EXAMS_SLUG, tone: 'urgent' as const }] : []),
        ...(usable && !usable.today?.completed
          ? [{
              key: 'practice',
              title: usable.today ? m.account.practiceContinue : m.account.focus.practice,
              hint: usable.streak.current > 0 ? m.account.focus.streak(usable.streak.current) : m.account.practicePitch,
              href: PRACTICE_SLUG,
              tone: 'normal' as const,
            }]
          : []),
        ...(behind.length
          ? [{
              key: 'subscriptions',
              title: m.account.subs.behindTask(behind.length),
              hint: behind.some((row) => row.state === 'overdue') ? m.account.subs.behindOverdue : m.account.subs.behindGrace,
              href: '#subscriptions',
              tone: behind.some((row) => row.state === 'overdue') ? ('urgent' as const) : ('normal' as const),
            }]
          : renewSoon.length
            ? [{
                key: 'subscriptions',
                title: m.account.subs.renewTask(renewSoon.length),
                hint: m.account.subs.renewHint,
                href: '#subscriptions',
                tone: 'normal' as const,
              }]
            : []),
        ...(waiting.length
          ? [{
              key: 'orders',
              title: m.account.focus.orders(waiting.length),
              hint: waiting.some((order) => order.status === 'REJECTED') ? m.account.focus.ordersRejected : m.account.focus.ordersHint,
              href: ORDERS_SLUG,
              tone: waiting.some((order) => order.status === 'REJECTED') ? ('urgent' as const) : ('normal' as const),
            }]
          : []),
      ],
    },
    guardian,
    guardianError: query.ge ?? null,
    guardianSaved: query.gs === '1',
    m,
    f,
    student,
    name: student.displayName ?? student.fullname,
    courses,
    orders,
    certificates,
    exams,
    practice: usable,
    openExams,
    waitingOrders: waiting.length,
    profileShare: share,
    origin,
    scheduleHref: SCHEDULE_SLUG,
    joinError: query.e,
    joinedGroup: query.joined,
  };
}

function subscriptionAccess(row: MySubscription, m: Awaited<ReturnType<typeof getI18n>>['m'], f: Awaited<ReturnType<typeof getI18n>>['f']) {
  if (row.state === 'frozen') return m.account.subs.frozen;
  if (row.state === 'scheduled') return row.accessUntil ? m.account.subs.until(f.date(row.accessUntil)) : m.account.subs.scheduled;
  if (!row.accessUntil) return m.account.subs.open;
  return new Date(row.accessUntil).getTime() <= Date.now() ? m.account.subs.endedOn(f.date(row.accessUntil)) : m.account.subs.until(f.date(row.accessUntil));
}

const TZ = 'Africa/Cairo';
const cairoDay = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

function upNext(
  schedule: Awaited<ReturnType<typeof getMySchedule>>,
  m: Awaited<ReturnType<typeof getI18n>>['m'],
  locale: string,
) {
  if (!schedule) return null;
  const now = new Date(schedule.now);
  const item = schedule.items.find((row) => !row.cancelled && new Date(row.endsAt ?? row.startsAt) > now);
  if (!item) return null;
  const tag = locale === 'en' ? 'en-GB' : 'ar-EG';
  const starts = new Date(item.startsAt);
  const time = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  const key = cairoDay(starts);
  const today = cairoDay(now);
  const tomorrow = cairoDay(new Date(now.getTime() + 86_400_000));
  const day =
    key === today ? m.account.focus.today : key === tomorrow ? m.account.focus.tomorrow : new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: TZ }).format(starts);
  return {
    ...item,
    serverNow: schedule.now,
    when: `${day}${m.common.sep}${time.format(starts)}${item.endsAt ? ` — ${time.format(new Date(item.endsAt))}` : ''}`,
    live: sessionState(item.startsAt, item.endsAt, now.getTime()).phase === 'live',
    href: `${SCHEDULE_SLUG}?week=${key}&day=${key}`,
    todayCount: schedule.items.filter((row) => !row.cancelled && cairoDay(new Date(row.startsAt)) === today).length,
  };
}

export type AccountViewProps = Awaited<ReturnType<typeof loadAccountView>>;
export type AccountFocus = AccountViewProps['focus'];
