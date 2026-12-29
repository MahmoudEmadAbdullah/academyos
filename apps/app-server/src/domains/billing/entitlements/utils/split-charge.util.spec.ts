import { splitCharge } from './split-charge.util';

describe('splitCharge', () => {
  it.each([
    ['جوّه الحدّ كله', 500, 100, 20, { fromMonthly: 20, fromExtra: 0 }],
    ['بيوصل الحدّ بالظبط', 500, 480, 20, { fromMonthly: 20, fromExtra: 0 }],
    ['بيعدّي الحدّ في النص', 500, 490, 20, { fromMonthly: 10, fromExtra: 10 }],
    ['الحدّ خلص قبله', 500, 500, 20, { fromMonthly: 0, fromExtra: 20 }],
    ['العدّاد عدّى الحدّ قبل كده (خصمان متزامنان)', 500, 520, 20, { fromMonthly: 0, fromExtra: 20 }],
    ['خصم أكبر من الحدّ كله', 500, 0, 800, { fromMonthly: 500, fromExtra: 300 }],
  ])('%s', (_name, limit, usedBefore, amount, expected) => {
    expect(splitCharge(limit, usedBefore, amount)).toEqual(expected);
  });
});
