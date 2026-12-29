import { generateAffiliateCode, isReservedAffiliateCode, normalizeAffiliateCode } from './affiliate-code.util';
import { assessReferral, canonicalEmail } from './assess-referral.util';
import { commissionBase, commissionFor, commissionState, summarizeCommissions, type LedgerMove } from './commission.util';
import { WalletDirection, WalletReason } from '@academyos/enums';

describe('normalizeAffiliateCode', () => {
  it('بيكبّر وبيشيل المسافات والشرط', () => {
    expect(normalizeAffiliateCode(' ahmed-10 ')).toBe('AHMED10');
    expect(normalizeAffiliateCode('mo_salah')).toBe('MOSALAH');
  });
  it('الأرقام العربي بتتحوّل', () => {
    expect(normalizeAffiliateCode('ali٢٠٢٦')).toBe('ALI2026');
  });
  it('الطول والحروف', () => {
    expect(normalizeAffiliateCode('abc')).toBeNull();
    expect(normalizeAffiliateCode('A'.repeat(17))).toBeNull();
    expect(normalizeAffiliateCode('محمد')).toBeNull();
    expect(normalizeAffiliateCode('ab$cd')).toBeNull();
    expect(normalizeAffiliateCode(null)).toBeNull();
  });
});

describe('isReservedAffiliateCode', () => {
  it('اسم الشركة جوّه الكود', () => {
    expect(isReservedAffiliateCode('ACADEMYOS10')).toBe(true);
    expect(isReservedAffiliateCode('MYACADEMYOS')).toBe(true);
  });
  it('الكلمات الرسمية بالتطابق بس', () => {
    expect(isReservedAffiliateCode('ADMIN')).toBe(true);
    expect(isReservedAffiliateCode('ADMINAHMED')).toBe(false);
    expect(isReservedAffiliateCode('AHMED')).toBe(false);
  });
});

describe('generateAffiliateCode', () => {
  it('بيعدّي من النمط ومش محجوز', () => {
    for (let i = 0; i < 50; i++) {
      const code = generateAffiliateCode();
      expect(normalizeAffiliateCode(code)).toBe(code);
      expect(code).not.toMatch(/[O0I1]/);
    }
  });
});

describe('canonicalEmail', () => {
  it('جيميل من غير نقط ولا +', () => {
    expect(canonicalEmail('A.Hmed+aff@Gmail.com')).toBe('ahmed@gmail.com');
    expect(canonicalEmail('ahmed@googlemail.com')).toBe('ahmed@gmail.com');
  });
  it('غير جيميل: النقط فاضلة', () => {
    expect(canonicalEmail('a.hmed+x@outlook.com')).toBe('a.hmed@outlook.com');
  });
});

describe('assessReferral', () => {
  const aff = { id: 'a', email: 'ahmed@gmail.com', emailVerified: true, phone: '+201000000001', phoneVerified: true };
  const ref = { id: 'b', email: 'sara@gmail.com', emailVerified: true, phone: '+201000000002', phoneVerified: true };
  const none = { sameDevice: false, sameIp: false };

  it('سليم', () => expect(assessReferral(aff, ref, none)).toEqual({ review: 'clear', flags: [] }));
  it('نفس الحساب', () => expect(assessReferral(aff, { ...ref, id: 'a' }, none).review).toBe('rejected'));
  it('نفس البريد الموثَّق بشكل تاني', () => {
    expect(assessReferral(aff, { ...ref, email: 'a.h.m.e.d+2@gmail.com' }, none).review).toBe('rejected');
  });
  it('نفس البريد بس مش موثَّق في طرف = مابيتقارنش', () => {
    expect(assessReferral(aff, { ...ref, email: 'ahmed@gmail.com', emailVerified: false }, none).review).toBe('clear');
  });
  it('نفس التليفون الموثَّق', () => {
    expect(assessReferral(aff, { ...ref, phone: '+201000000001' }, none).review).toBe('rejected');
  });
  it('حساب فريق', () => {
    expect(assessReferral({ ...aff, internal: true }, ref, none).review).toBe('rejected');
    expect(assessReferral(aff, { ...ref, internal: true }, none).review).toBe('rejected');
  });
  it('الجهاز والعنوان = مراجعة بالإشارتين', () => {
    expect(assessReferral(aff, ref, { sameDevice: true, sameIp: true })).toEqual({ review: 'flagged', flags: ['same_device', 'same_ip'] });
    expect(assessReferral(aff, ref, { sameDevice: false, sameIp: true })).toEqual({ review: 'flagged', flags: ['same_ip'] });
  });
});

describe('commissionFor', () => {
  it('١٥٪ ولتحت', () => {
    expect(commissionFor(100_000, 1500)).toBe(15_000);
    expect(commissionFor(99_999, 1500)).toBe(14_999);
    expect(commissionFor(7, 1500)).toBe(1);
  });
  it('صفر وسالب', () => {
    expect(commissionFor(0, 1500)).toBe(0);
    expect(commissionFor(-500, 1500)).toBe(0);
    expect(commissionFor(1000, 0)).toBe(0);
  });
});

describe('commissionBase', () => {
  let n = 0;
  const move = (direction: WalletDirection, reason: WalletReason, amountMinor: number, ref?: [string, string]): LedgerMove => ({
    id: `m${++n}`,
    direction,
    reason,
    amountMinor,
    ref: ref ? { kind: ref[0], id: ref[1] } : null,
  });
  const credit = (reason: WalletReason, amount: number, ref?: [string, string]) => move(WalletDirection.CREDIT, reason, amount, ref);
  const debit = (reason: WalletReason, amount: number, ref?: [string, string]) => move(WalletDirection.DEBIT, reason, amount, ref);

  it('اشتراك كله كاش', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    expect(commissionBase([credit(WalletReason.TOP_UP, 50_000), sub], sub.id)).toBe(50_000);
  });

  it('اشتراك من منحة الإدارة = صفر', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    expect(commissionBase([credit(WalletReason.ADMIN_CREDIT, 50_000), sub], sub.id)).toBe(0);
  });

  it('أرباح تسويق اتحوّلت للمحفظة مش كاش', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 30_000, ['subscription', 's1']);
    expect(commissionBase([credit(WalletReason.AFFILIATE, 30_000), sub], sub.id)).toBe(0);
  });

  it('مخلوط: الكاش بس', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    expect(commissionBase([credit(WalletReason.ADMIN_CREDIT, 30_000), credit(WalletReason.TOP_UP, 20_000), sub], sub.id)).toBe(20_000);
  });

  it('الكاش بيتصرف الأول: حزمة قبل الاشتراك أكلت الكاش', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    const moves = [credit(WalletReason.TOP_UP, 20_000), credit(WalletReason.ADMIN_CREDIT, 50_000), debit(WalletReason.QUOTA_PACK, 20_000, ['quota_pack', 'p1']), sub];
    expect(commissionBase(moves, sub.id)).toBe(0);
  });

  it('رجوع خصم بيرجّع الكاش اللي اتاخد منه', () => {
    const first = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    const back = credit(WalletReason.REVERSAL, 50_000, ['subscription', 's1']);
    const second = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's2']);
    expect(commissionBase([credit(WalletReason.TOP_UP, 50_000), first, back, second], second.id)).toBe(50_000);
  });

  it('الحركات بعد الخصم مابتأثّرش', () => {
    const sub = debit(WalletReason.SUBSCRIPTION, 50_000, ['subscription', 's1']);
    expect(commissionBase([credit(WalletReason.TOP_UP, 50_000), sub, debit(WalletReason.ADMIN_DEBIT, 10_000)], sub.id)).toBe(50_000);
  });

  it('خصم مش في القايمة = صفر', () => {
    expect(commissionBase([credit(WalletReason.TOP_UP, 50_000)], 'nope')).toBe(0);
  });
});

describe('commissionState', () => {
  const now = new Date('2026-10-27T12:00:00Z');
  const base = { amountMinor: 1000, holdUntil: new Date('2026-10-27T12:00:00Z'), blocked: false };

  it('بالترتيب', () => {
    expect(commissionState({ ...base, reversedAt: now, payoutStatus: 'paid' }, now)).toBe('reversed');
    expect(commissionState({ ...base, payoutStatus: 'paid' }, now)).toBe('paid_out');
    expect(commissionState({ ...base, payoutStatus: 'requested', blocked: true }, now)).toBe('reserved');
    expect(commissionState({ ...base, blocked: true }, now)).toBe('on_hold');
  });
  it('حدّ التعليق بالظبط = متاح', () => {
    expect(commissionState(base, now)).toBe('available');
    expect(commissionState({ ...base, holdUntil: new Date(now.getTime() + 1) }, now)).toBe('pending');
  });
  it('طلب مرفوض أو ملغي = الصفّ رجع متاح', () => {
    expect(commissionState({ ...base, payoutStatus: 'rejected' }, now)).toBe('available');
  });
});

describe('summarizeCommissions', () => {
  const now = new Date('2026-10-27T12:00:00Z');
  const past = new Date('2026-10-01T00:00:00Z');
  it('التصحيح السالب بيقلّل المتاح', () => {
    const totals = summarizeCommissions(
      [
        { amountMinor: 15_000, holdUntil: past, blocked: false },
        { amountMinor: -5_000, holdUntil: past, blocked: false },
        { amountMinor: 7_500, holdUntil: past, blocked: false, payoutStatus: 'paid' },
        { amountMinor: 3_000, holdUntil: past, blocked: false, reversedAt: past },
      ],
      now,
    );
    expect(totals.available).toBe(10_000);
    expect(totals.paid_out).toBe(7_500);
    expect(totals.reversed).toBe(3_000);
    expect(totals.earned).toBe(17_500);
  });
});
