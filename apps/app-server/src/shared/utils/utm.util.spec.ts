import { UTM_MAX_LENGTH, normalizeUtm } from './utm.util';

describe('normalizeUtm', () => {
  it('مفيش قيمة ← null كله', () => {
    expect(normalizeUtm(null)).toBeNull();
    expect(normalizeUtm({})).toBeNull();
    expect(normalizeUtm({ utm_source: '   ', utm_medium: 5 })).toBeNull();
  });

  it('المصدر والوسيط بحروف صغيرة، والحملة زي ما هي', () => {
    expect(normalizeUtm({ utm_source: ' Facebook ', utm_medium: 'CPC', utm_campaign: 'Back_To_School' })).toMatchObject({
      utm_source: 'facebook',
      utm_medium: 'cpc',
      utm_campaign: 'Back_To_School',
      utm_content: null,
    });
  });

  it('بيشيل الرموز الغريبة وبيقصّ الطويل', () => {
    const utm = normalizeUtm({ utm_source: '<script>x</script>', utm_campaign: 'a'.repeat(500) });
    expect(utm?.utm_source).toBe('scriptx/script');
    expect(utm?.utm_campaign).toHaveLength(UTM_MAX_LENGTH);
  });

  it('العربي مسموح', () => {
    expect(normalizeUtm({ utm_campaign: 'عودة المدارس' })?.utm_campaign).toBe('عودة المدارس');
  });

  it('حقول مش من القايمة بتتجاهل', () => {
    expect(normalizeUtm({ utm_source: 'x', role: 'ADMIN' })).not.toHaveProperty('role');
  });
});
