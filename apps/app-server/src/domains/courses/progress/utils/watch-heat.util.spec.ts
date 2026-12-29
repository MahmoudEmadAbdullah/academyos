import { HeatRow, buildLessonHeat } from './watch-heat.util';

const row = (watched: number[][], extra: Partial<HeatRow> = {}): HeatRow => ({
  watched,
  durationSec: 100,
  lastPositionSec: watched.length ? watched[watched.length - 1][1] : 0,
  completed: false,
  ...extra,
});

describe('buildLessonHeat', () => {
  it('من غير مشاهدة ← خريطة فاضية مش قسمة على صفر', () => {
    const heat = buildLessonHeat([], 10);
    expect(heat.viewers).toBe(0);
    expect(heat.averagePercent).toBe(0);
    expect(heat.buckets).toHaveLength(10);
    expect(heat.biggestDrop).toBeNull();
    expect(heat.skipped).toBeNull();
  });

  it('بيعدّ كل شريحة بعدد اللي شافوها', () => {
    const heat = buildLessonHeat(
      [row([[0, 100]], { completed: true }), row([[0, 50]]), row([[0, 20]])],
      10,
    );
    expect(heat.viewers).toBe(3);
    expect(heat.completed).toBe(1);
    expect(heat.buckets.map((bucket) => bucket.viewers)).toEqual([3, 3, 2, 2, 2, 1, 1, 1, 1, 1]);
    expect(heat.endPercent).toBe(33);
    expect(heat.averagePercent).toBe(57);
  });

  it('الشريحة اللي اتشاف أقل من نصّها مابتتحسبش', () => {
    const heat = buildLessonHeat([row([[0, 14]])], 10);
    expect(heat.buckets[0].viewers).toBe(1);
    expect(heat.buckets[1].viewers).toBe(0);
  });

  it('أكبر انخفاض عند الشريحة اللي أكتر ناس سابوا قبلها', () => {
    const heat = buildLessonHeat([row([[0, 100]]), row([[0, 30]]), row([[0, 30]]), row([[0, 30]])], 10);
    expect(heat.biggestDrop).toEqual({ atSec: 30, students: 3 });
  });

  it('الجزء المتخطّى حفرة بين قمّتين — مش نزول آخر الدرس', () => {
    const skipper = row([[0, 30], [50, 100]]);
    const heat = buildLessonHeat([skipper, skipper, row([[0, 100]])], 10);
    expect(heat.skipped).toEqual({ atSec: 30, students: 2 });

    const leavers = buildLessonHeat([row([[0, 40]]), row([[0, 100]])], 10);
    expect(leavers.skipped).toBeNull();
  });

  it('مكان التوقّف لغير المكتملين بس', () => {
    const heat = buildLessonHeat(
      [row([[0, 35]], { lastPositionSec: 35 }), row([[0, 100]], { completed: true, lastPositionSec: 100 })],
      10,
    );
    expect(heat.buckets[3].stopped).toBe(1);
    expect(heat.buckets.reduce((sum, bucket) => sum + bucket.stopped, 0)).toBe(1);
  });

  it('كل صف بيتقسّم على مدّته — فيديو اتبدّل بأطول مايظلمش اللي شاف القديم كله', () => {
    const heat = buildLessonHeat(
      [row([[0, 50]], { durationSec: 50, completed: true }), row([[0, 100]]), row([[0, 100]])],
      10,
    );
    expect(heat.durationSec).toBe(100);
    expect(heat.buckets[9].viewers).toBe(3);
  });
});

describe('buildLessonHeat — الإعادة', () => {
  const row = (views?: number[]) => ({
    watched: [[0, 40]],
    durationSec: 40,
    lastPositionSec: 40,
    completed: true,
    views,
  });

  it('الإعادة = المرّات فوق أول مرّة، مجموعة على الطلاب', () => {
    const heat = buildLessonHeat([row([10, 30, 10, 10]), row([10, 20, 10, 10])], 4);
    expect(heat.buckets.map((bucket) => bucket.replays)).toEqual([0, 3, 0, 0]);
    expect(heat.mostReplayed).toEqual({ atSec: 10, times: 3, students: 2 });
    expect(heat.tracked).toBe(2);
  });

  it('أقل من نصّ شريحة زيادة مش إعادة', () => {
    expect(buildLessonHeat([row([14, 10, 10, 10])], 4).buckets[0].replays).toBe(0);
    expect(buildLessonHeat([row([15, 10, 10, 10])], 4).buckets[0].replays).toBe(1);
  });

  it('صفوف من غير عدّاد (أو بتقسيم تاني) مابتتعدّش', () => {
    const heat = buildLessonHeat([row(), row([1, 2])], 4);
    expect(heat.tracked).toBe(0);
    expect(heat.mostReplayed).toBeNull();
    expect(heat.viewers).toBe(2);
  });
});
