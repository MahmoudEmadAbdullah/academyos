import { addPlays, takePlaySeconds } from './view-buckets.util';

describe('addPlays', () => {
  it('بيوزّع المقطع على أجزائه', () => {
    expect(addPlays([], [[5, 25]], 100, 10)).toEqual([5, 10, 5, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('الإعادة بتتحسب كل مرّة — مفيش دمج', () => {
    const once = addPlays([], [[0, 10]], 100, 10);
    const twice = addPlays(once, [[0, 10], [0, 10]], 100, 10);
    expect(twice[0]).toBe(30);
  });

  it('بيقصّ على مدّة الفيديو وبيتجاهل المقاطع الفاضية', () => {
    expect(addPlays([], [[95, 130], [40, 40], [-5, 3]], 100, 10)).toEqual([3, 0, 0, 0, 0, 0, 0, 0, 0, 5]);
  });

  it('عدّادات بطول مختلف (تقسيم قديم) بتبدأ من الصفر', () => {
    expect(addPlays([1, 2, 3], [[0, 10]], 100, 10)[0]).toBe(10);
  });

  it('مابيلمسش المصفوفة الأصلية', () => {
    const views = new Array(10).fill(0);
    addPlays(views, [[0, 10]], 100, 10);
    expect(views[0]).toBe(0);
  });

  it('مدّة صفر = من غير تغيير', () => {
    expect(addPlays([], [[0, 10]], 0, 4)).toEqual([0, 0, 0, 0]);
  });
});

describe('takePlaySeconds', () => {
  it('بياخد بالترتيب وبيقطع آخر مقطع', () => {
    expect(takePlaySeconds([[0, 10], [0, 10], [50, 60]], 15)).toEqual([[0, 10], [0, 5]]);
  });

  it('رصيد صفر = مفيش', () => {
    expect(takePlaySeconds([[0, 10]], 0)).toEqual([]);
  });
});
