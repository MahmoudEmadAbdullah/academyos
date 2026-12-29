import { tuitionFlag, tuitionReminderCopy, whatsappNumber } from './tuition-reminder.util';
import { TuitionFlagState } from '@academyos/enums';

const charge = (amount: number, paid = 0, extra: Partial<{ discountMinor: number; needsDecision: boolean; month: string }> = {}) => ({
  amountMinor: amount,
  discountMinor: extra.discountMinor ?? 0,
  paidMinor: paid,
  needsDecision: extra.needsDecision ?? false,
  month: extra.month ?? '2026-11',
});

describe('علامة الرسوم', () => {
  it('مفيش حاجة مفتوحة = من غير علامة', () => {
    expect(tuitionFlag([])).toBeNull();
    expect(tuitionFlag([charge(10000, 10000)])).toBeNull();
    expect(tuitionFlag([charge(10000, 8000, { discountMinor: 2000 })])).toBeNull();
  });

  it('مادفعش خالص', () => {
    expect(tuitionFlag([charge(10000)])).toEqual({ state: TuitionFlagState.UNPAID, dueMinor: 10000, months: ['2026-11'] });
  });

  it('دفع جزء', () => {
    expect(tuitionFlag([charge(10000, 4000)])).toEqual({ state: TuitionFlagState.PARTIAL, dueMinor: 6000, months: ['2026-11'] });
  });

  it('شهر فات مادفعش + الشهر ده جزء = مادفعش، والشهور مترتّبة', () => {
    expect(tuitionFlag([charge(10000, 4000), charge(10000, 0, { month: '2026-10' })])).toEqual({
      state: TuitionFlagState.UNPAID,
      dueMinor: 16000,
      months: ['2026-10', '2026-11'],
    });
  });

  it('مستنّي قرار الإدارة بس — من غير مبلغ', () => {
    expect(tuitionFlag([charge(10000, 0, { needsDecision: true })])).toEqual({ state: TuitionFlagState.DECISION, dueMinor: 0, months: ['2026-11'] });
  });
});

describe('نصّ التذكير', () => {
  const input = { student: 'أحمد', platform: 'سنتر النخبة', contact: '01012345678', items: ['فيزياء — نوفمبر ٢٠٢٦: ١٠٠ جنيه'], total: '١٠٠ جنيه' };
  it('بالعربي فيه البنود والإجمالي والتواصل', () => {
    const copy = tuitionReminderCopy(input, 'ar');
    expect(copy.subject).toContain('أحمد');
    expect(copy.lines).toContain('• فيزياء — نوفمبر ٢٠٢٦: ١٠٠ جنيه');
    expect(copy.lines.join('\n')).toContain('١٠٠ جنيه');
    expect(copy.lines.join('\n')).toContain('01012345678');
  });
  it('وبالإنجليزي', () => {
    expect(tuitionReminderCopy(input, 'en').lines[0]).toMatch(/^This is a reminder/);
  });
});

describe('رقم واتساب', () => {
  it('أرقام بس من غير +', () => {
    expect(whatsappNumber('+201012345678')).toBe('201012345678');
    expect(whatsappNumber(null)).toBeNull();
    expect(whatsappNumber('123')).toBeNull();
  });
});
