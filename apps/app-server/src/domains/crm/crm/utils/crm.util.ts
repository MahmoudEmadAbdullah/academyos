import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import { CRM_BUSINESS_HOURS, CRM_COMMIT_HORIZON_DAYS, CRM_INFLUENCE_WINDOW_MS, CRM_NAME_MAX } from 'src/shared/constants';
import { arabicToEnglishNumbers, normalizeEmail } from 'src/shared/utils/phone.util';
import {
  CRM_DEAL_STAGES,
  CrmAttribution,
  CrmContactSource,
  CrmDealStage,
  CrmLifecycle,
} from '@academyos/constants';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export function normalizeCrmPhone(raw: string | null | undefined, country: CountryCode = 'EG'): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const parsed = parsePhoneNumberFromString(arabicToEnglishNumbers(raw.trim()), country);
  return parsed && parsed.isValid() ? parsed.number : null;
}

export function normalizeCrmEmail(raw: string | null | undefined): string | null {
  return typeof raw === 'string' && raw.trim() ? normalizeEmail(raw) : null;
}

export function normalizeCrmName(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, CRM_NAME_MAX);
}

export interface RouteCandidate {
  id: string;
  weight: number;
  dailyCapacity: number | null;
  awayUntil: Date | null;
}

export function pickAssignee(
  candidates: RouteCandidate[],
  todayLoad: ReadonlyMap<string, number>,
  now: Date,
  previousOwner?: string | null,
): string | null {
  const available = candidates.filter((rep) => !rep.awayUntil || rep.awayUntil <= now);
  if (previousOwner && available.some((rep) => rep.id === previousOwner)) return previousOwner;

  const eligible = available
    .filter((rep) => rep.weight > 0)
    .filter((rep) => rep.dailyCapacity === null || (todayLoad.get(rep.id) ?? 0) < rep.dailyCapacity)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (!eligible.length) return null;

  const offset = Math.floor(now.getTime() / DAY) % eligible.length;
  const rotated = [...eligible.slice(offset), ...eligible.slice(0, offset)];
  let best = rotated[0];
  for (const rep of rotated) {
    const ratio = (todayLoad.get(rep.id) ?? 0) / rep.weight;
    if (ratio < (todayLoad.get(best.id) ?? 0) / best.weight) best = rep;
  }
  return best.id;
}

export interface BusinessHours {
  days: readonly number[];
  startHour: number;
  endHour: number;
}

const CAIRO_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Cairo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function cairoParts(date: Date): { day: number; minutes: number } {
  const parts = CAIRO_PARTS.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export function slaDueAt(start: Date, minutes: number, hours: BusinessHours = CRM_BUSINESS_HOURS): Date {
  let cursor = new Date(Math.floor(start.getTime() / MINUTE) * MINUTE);
  let left = minutes;
  for (let guard = 0; guard < 24 * 30 && left > 0; guard++) {
    const { day, minutes: now } = cairoParts(cursor);
    const open = hours.startHour * 60;
    const close = hours.endHour * 60;
    if (!hours.days.includes(day) || now >= close) {
      cursor = new Date(cursor.getTime() + (24 * 60 - now) * MINUTE);
      continue;
    }
    if (now < open) {
      cursor = new Date(cursor.getTime() + (open - now) * MINUTE);
      continue;
    }
    const step = Math.min(left, close - now);
    cursor = new Date(cursor.getTime() + step * MINUTE);
    left -= step;
  }
  return cursor;
}

export interface LifecycleFacts {
  hasUser: boolean;
  subscription: { period: string | null; endsAt: Date } | null;
  everPaid: boolean;
}

export function crmLifecycle(facts: LifecycleFacts, now: Date): CrmLifecycle {
  if (!facts.hasUser) return 'lead';
  const sub = facts.subscription;
  if (sub && sub.endsAt > now) return sub.period ? 'customer' : 'trial';
  if (sub || facts.everPaid) return facts.everPaid ? 'expired' : 'signed_up';
  return 'signed_up';
}

export interface StageFacts {
  reached: boolean;
  qualified: boolean;
  hasPublishedCourse: boolean;
  hasTargetPlan: boolean;
  amountMinor: number | null;
  expectedCloseAt: Date | null;
}

export function stageBlocker(target: CrmDealStage, facts: StageFacts, now: Date): string | null {
  const index = CRM_DEAL_STAGES.indexOf(target);
  const at = (stage: CrmDealStage) => index >= CRM_DEAL_STAGES.indexOf(stage);
  if (at('qualified') && !facts.reached) return 'سجّل تواصلًا وصلت فيه إلى العميل أولًا';
  if (at('qualified') && !facts.qualified) return 'أكمل بيانات التأهيل: نوع العميل وعدد الطلاب والاحتياج';
  if (at('trial_active') && !facts.hasPublishedCourse) return 'هذه المرحلة تتطلّب منصّة فيها كورس منشور';
  if (at('proposal') && (!facts.hasTargetPlan || !facts.amountMinor)) return 'حدّد الباقة المقترحة وقيمة الصفقة أولًا';
  if (at('commit')) {
    const horizon = now.getTime() + CRM_COMMIT_HORIZON_DAYS * DAY;
    if (!facts.expectedCloseAt || facts.expectedCloseAt.getTime() > horizon) return 'حدّد موعد إغلاق متوقّعًا خلال ١٤ يومًا';
  }
  return null;
}

export function dealAttribution(source: CrmContactSource, lastReachedAt: Date | null, paidAt: Date): CrmAttribution {
  if (!lastReachedAt || lastReachedAt > paidAt) return 'none';
  if (source === 'manual' || source === 'sales_request') return 'sourced';
  return paidAt.getTime() - lastReachedAt.getTime() <= CRM_INFLUENCE_WINDOW_MS ? 'influenced' : 'none';
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export const ratio = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);

export function businessMinutesBetween(from: Date, to: Date, hours: BusinessHours = CRM_BUSINESS_HOURS): number {
  if (to <= from) return 0;
  let cursor = new Date(Math.floor(from.getTime() / MINUTE) * MINUTE);
  let total = 0;
  for (let guard = 0; guard < 24 * 400 && cursor < to; guard++) {
    const { day, minutes: now } = cairoParts(cursor);
    const open = hours.startHour * 60;
    const close = hours.endHour * 60;
    const remaining = Math.floor((to.getTime() - cursor.getTime()) / MINUTE);
    if (remaining <= 0) break;
    if (!hours.days.includes(day) || now >= close) {
      cursor = new Date(cursor.getTime() + (24 * 60 - now) * MINUTE);
      continue;
    }
    if (now < open) {
      cursor = new Date(cursor.getTime() + (open - now) * MINUTE);
      continue;
    }
    const step = Math.min(remaining, close - now);
    total += step;
    cursor = new Date(cursor.getTime() + step * MINUTE);
  }
  return total;
}
