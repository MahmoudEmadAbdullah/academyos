import { SupportedLocale } from 'src/shared/constants';
import { TuitionFlagState } from '@academyos/enums';

export type OpenCharge = { amountMinor: number; discountMinor: number; paidMinor: number; needsDecision?: boolean | null; month: string | null };

export function tuitionFlag(charges: OpenCharge[]): { state: TuitionFlagState; dueMinor: number; months: string[] } | null {
  let due = 0;
  let unpaid = false;
  let decision = false;
  const months = new Set<string>();
  for (const row of charges) {
    if (row.needsDecision) {
      decision = true;
      if (row.month) months.add(row.month);
      continue;
    }
    const remaining = row.amountMinor - row.discountMinor - row.paidMinor;
    if (remaining <= 0) continue;
    due += remaining;
    if (row.paidMinor === 0) unpaid = true;
    if (row.month) months.add(row.month);
  }
  if (!due && !decision) return null;
  const state = unpaid ? TuitionFlagState.UNPAID : due ? TuitionFlagState.PARTIAL : TuitionFlagState.DECISION;
  return { state, dueMinor: due, months: [...months].sort() };
}

export interface ReminderCopyInput {
  student: string;
  platform: string;
  contact: string;
  items: string[];
  total: string;
}

export function tuitionReminderCopy(input: ReminderCopyInput, locale: SupportedLocale): { subject: string; title: string; lines: string[] } {
  return locale === 'ar'
    ? {
        subject: `تذكير برسوم ${input.student} — ${input.platform}`,
        title: `تذكير برسوم ${input.student}`,
        lines: [
          `نودّ تذكيركم بأن رسوم ${input.student} التالية لم تُسدَّد بعد:`,
          ...input.items.map((item) => `• ${item}`),
          `الإجمالي المتبقّي: ${input.total}.`,
          'يُرجى السداد في استقبال السنتر. إن كنتم قد سدّدتم بالفعل فنعتذر عن هذه الرسالة.',
          `للاستفسار: ${input.platform} — ${input.contact}`,
        ],
      }
    : {
        subject: `Fee reminder for ${input.student} — ${input.platform}`,
        title: `Fee reminder for ${input.student}`,
        lines: [
          `This is a reminder that the following fees for ${input.student} have not been paid yet:`,
          ...input.items.map((item) => `• ${item}`),
          `Total remaining: ${input.total}.`,
          'Please pay at the center reception. If you have already paid, please disregard this message.',
          `For questions: ${input.platform} — ${input.contact}`,
        ],
      };
}

export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? '').replace(/[^\d]/g, '');
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}
