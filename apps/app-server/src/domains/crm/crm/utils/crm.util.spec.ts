import {
  businessMinutesBetween,
  crmLifecycle,
  dealAttribution,
  median,
  normalizeCrmEmail,
  normalizeCrmName,
  normalizeCrmPhone,
  pickAssignee,
  ratio,
  slaDueAt,
  stageBlocker,
  type RouteCandidate,
  type StageFacts,
} from './crm.util';

const cairo = (iso: string) => new Date(`${iso}+02:00`);

describe('normalize', () => {
  it('التليفون المصري بكل أشكاله = نفس E.164', () => {
    for (const raw of ['01001234567', '+201001234567', '00201001234567', '٠١٠٠١٢٣٤٥٦٧', ' 010 0123 4567 ']) {
      expect(normalizeCrmPhone(raw)).toBe('+201001234567');
    }
  });

  it('رقم مش صالح = null مش رمي', () => {
    expect(normalizeCrmPhone('123')).toBeNull();
    expect(normalizeCrmPhone('')).toBeNull();
    expect(normalizeCrmPhone(null)).toBeNull();
  });

  it('الدولي بـ+ مقبول', () => expect(normalizeCrmPhone('+966501234567')).toBe('+966501234567'));

  it('البريد حروف صغيرة والغلط null', () => {
    expect(normalizeCrmEmail(' A@B.Com ')).toBe('a@b.com');
    expect(normalizeCrmEmail('not-mail')).toBeNull();
  });

  it('الاسم من غير وسوم ومسافات', () => expect(normalizeCrmName('  <b>محمد</b>   أحمد ')).toBe('محمد أحمد'));
});

describe('pickAssignee', () => {
  const now = cairo('2026-11-10T12:00:00');
  const rep = (id: string, extra: Partial<RouteCandidate> = {}): RouteCandidate => ({ id, weight: 1, dailyCapacity: null, awayUntil: null, ...extra });

  it('مفيش فريق = الحوض', () => expect(pickAssignee([], new Map(), now)).toBeNull());

  it('الأقل عملاء النهارده', () => {
    expect(pickAssignee([rep('a'), rep('b')], new Map([['a', 3], ['b', 1]]), now)).toBe('b');
  });

  it('الوزن: ضعف الوزن ياخد ضعف العدد', () => {
    expect(pickAssignee([rep('a', { weight: 2 }), rep('b')], new Map([['a', 3], ['b', 2]]), now)).toBe('a');
    expect(pickAssignee([rep('a', { weight: 2 }), rep('b')], new Map([['a', 4], ['b', 1]]), now)).toBe('b');
  });

  it('الغايب والواصل سقفه مابياخدوش', () => {
    const away = rep('a', { awayUntil: cairo('2026-11-11T00:00:00') });
    const full = rep('b', { dailyCapacity: 2 });
    expect(pickAssignee([away, full, rep('c')], new Map([['b', 2], ['c', 9]]), now)).toBe('c');
    expect(pickAssignee([away, full], new Map([['b', 2]]), now)).toBeNull();
  });

  it('الغياب اللي خلص مايمنعش', () => {
    expect(pickAssignee([rep('a', { awayUntil: cairo('2026-11-01T00:00:00') })], new Map(), now)).toBe('a');
  });

  it('المسؤول القديم بيكسب حتى لو عنده أكتر', () => {
    expect(pickAssignee([rep('a'), rep('b')], new Map([['a', 10]]), now, 'a')).toBe('a');
  });

  it('المسؤول القديم الغايب ← التوزيع العادي', () => {
    expect(pickAssignee([rep('a', { awayUntil: cairo('2026-12-01T00:00:00') }), rep('b')], new Map(), now, 'a')).toBe('b');
  });

  it('التعادل بيلف مع الأيام', () => {
    const reps = [rep('a'), rep('b'), rep('c')];
    const picks = new Set([0, 1, 2].map((d) => pickAssignee(reps, new Map(), new Date(now.getTime() + d * 86_400_000))));
    expect(picks.size).toBe(3);
  });
});

describe('slaDueAt — ساعات العمل', () => {
  it('جوّه الساعات: نفس اليوم', () => {
    expect(slaDueAt(cairo('2026-11-10T11:00:00'), 30)).toEqual(cairo('2026-11-10T11:30:00'));
  });

  it('بالليل: الساعة بتبدأ من فتح بكرة', () => {
    expect(slaDueAt(cairo('2026-11-10T23:00:00'), 15)).toEqual(cairo('2026-11-11T10:15:00'));
  });

  it('قبل الفتح: من الفتح', () => {
    expect(slaDueAt(cairo('2026-11-10T07:00:00'), 60)).toEqual(cairo('2026-11-10T11:00:00'));
  });

  it('بتعدّي آخر اليوم لليوم اللي بعده', () => {
    expect(slaDueAt(cairo('2026-11-12T17:00:00'), 240)).toEqual(cairo('2026-11-14T13:00:00'));
  });

  it('الجمعة كلها برّه', () => {
    expect(slaDueAt(cairo('2026-11-13T12:00:00'), 30)).toEqual(cairo('2026-11-14T10:30:00'));
  });

  it('دقايق الشغل بين لحظتين هي العكس', () => {
    const start = cairo('2026-11-12T17:00:00');
    expect(businessMinutesBetween(start, slaDueAt(start, 240))).toBe(240);
    expect(businessMinutesBetween(cairo('2026-11-13T09:00:00'), cairo('2026-11-13T20:00:00'))).toBe(0);
    expect(businessMinutesBetween(start, start)).toBe(0);
  });
});

describe('crmLifecycle', () => {
  const now = cairo('2026-11-10T12:00:00');
  const later = cairo('2026-11-20T00:00:00');
  const earlier = cairo('2026-11-01T00:00:00');

  it('من غير حساب = lead', () => expect(crmLifecycle({ hasUser: false, subscription: null, everPaid: false }, now)).toBe('lead'));
  it('حساب من غير منصّة', () => expect(crmLifecycle({ hasUser: true, subscription: null, everPaid: false }, now)).toBe('signed_up'));
  it('تجربة سارية', () => expect(crmLifecycle({ hasUser: true, subscription: { period: null, endsAt: later }, everPaid: false }, now)).toBe('trial'));
  it('مدفوع ساري', () => expect(crmLifecycle({ hasUser: true, subscription: { period: 'monthly', endsAt: later }, everPaid: true }, now)).toBe('customer'));
  it('دفع قبل كده وخلص', () => expect(crmLifecycle({ hasUser: true, subscription: { period: 'monthly', endsAt: earlier }, everPaid: true }, now)).toBe('expired'));
  it('تجربة خلصت من غير دفع = لسه مسجّل بس', () => expect(crmLifecycle({ hasUser: true, subscription: { period: null, endsAt: earlier }, everPaid: false }, now)).toBe('signed_up'));
});

describe('stageBlocker', () => {
  const now = cairo('2026-11-10T12:00:00');
  const facts: StageFacts = { reached: true, qualified: true, hasPublishedCourse: true, hasTargetPlan: true, amountMinor: 39900, expectedCloseAt: cairo('2026-11-15T00:00:00') };

  it('كل الشروط = مسموح لأي مرحلة', () => {
    for (const stage of ['new', 'qualified', 'trial_active', 'proposal', 'commit'] as const) expect(stageBlocker(stage, facts, now)).toBeNull();
  });

  it('«جديد» مالوش شروط', () => expect(stageBlocker('new', { ...facts, reached: false, qualified: false }, now)).toBeNull());
  it('التأهيل محتاج تواصل وبيانات', () => {
    expect(stageBlocker('qualified', { ...facts, reached: false }, now)).not.toBeNull();
    expect(stageBlocker('qualified', { ...facts, qualified: false }, now)).not.toBeNull();
  });
  it('القفز لعرض سعر بيفحص اللي قبله', () => expect(stageBlocker('proposal', { ...facts, qualified: false }, now)).not.toBeNull());
  it('عرض السعر محتاج باقة وقيمة', () => expect(stageBlocker('proposal', { ...facts, amountMinor: 0 }, now)).not.toBeNull());
  it('الالتزام بميعاد قريب', () => {
    expect(stageBlocker('commit', { ...facts, expectedCloseAt: null }, now)).not.toBeNull();
    expect(stageBlocker('commit', { ...facts, expectedCloseAt: cairo('2026-12-30T00:00:00') }, now)).not.toBeNull();
  });
});

describe('dealAttribution', () => {
  const paid = cairo('2026-11-20T12:00:00');
  it('مفيش تواصل = none', () => expect(dealAttribution('signup', null, paid)).toBe('none'));
  it('تواصل بعد الدفع مايتحسبش', () => expect(dealAttribution('signup', cairo('2026-11-21T00:00:00'), paid)).toBe('none'));
  it('تسجيل وتواصل قريب = بتأثير', () => expect(dealAttribution('signup', cairo('2026-11-15T00:00:00'), paid)).toBe('influenced'));
  it('تسجيل وتواصل قديم = none', () => expect(dealAttribution('signup', cairo('2026-10-01T00:00:00'), paid)).toBe('none'));
  it('يدوي أو طلب صريح واتواصلنا = مصدره المبيعات', () => {
    expect(dealAttribution('manual', cairo('2026-10-01T00:00:00'), paid)).toBe('sourced');
    expect(dealAttribution('sales_request', cairo('2026-11-19T00:00:00'), paid)).toBe('sourced');
  });
});

describe('median · ratio', () => {
  it('الوسيط', () => {
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 10])).toBe(2.5);
  });
  it('القسمة على صفر null', () => {
    expect(ratio(1, 0)).toBeNull();
    expect(ratio(1, 4)).toBe(0.25);
  });
});
