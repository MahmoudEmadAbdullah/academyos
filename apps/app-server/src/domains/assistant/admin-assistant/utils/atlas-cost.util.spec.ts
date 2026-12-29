import { atlasPricing, estimateCost } from './atlas-cost.util';

describe('atlasPricing', () => {
  it('السعران موجودان', () => {
    expect(atlasPricing({ ATLAS_PRICE_IN_PER_M_USD: '1.32', ATLAS_PRICE_OUT_PER_M_USD: '3.96' })).toEqual({ inputPerM: 1.32, outputPerM: 3.96 });
  });

  it.each([
    ['مفيش حاجة', {}],
    ['واحد بس', { ATLAS_PRICE_IN_PER_M_USD: '1' }],
    ['مش رقم', { ATLAS_PRICE_IN_PER_M_USD: 'x', ATLAS_PRICE_OUT_PER_M_USD: '2' }],
    ['سالب', { ATLAS_PRICE_IN_PER_M_USD: '-1', ATLAS_PRICE_OUT_PER_M_USD: '2' }],
  ])('من غير سعر كامل ← null: %s', (_label, env) => {
    expect(atlasPricing(env)).toBeNull();
  });
});

describe('estimateCost', () => {
  const pricing = { inputPerM: 1.32, outputPerM: 3.96 };

  it('دخل وخرج بسعريهما', () => {
    expect(estimateCost(1_000_000, 500_000, pricing)).toBe(3.3);
  });

  it('مقرّبة لأربع خانات', () => {
    expect(estimateCost(30_000, 873, pricing)).toBe(0.0431);
  });

  it('من غير سعر ← null مش صفر', () => {
    expect(estimateCost(1000, 1000, null)).toBeNull();
  });

  it('قيم سالبة مابتطلّعش تكلفة سالبة', () => {
    expect(estimateCost(-5, -5, pricing)).toBe(0);
  });
});
