import {
  PracticeCardState,
  lastDays,
  nextCardState,
  pickPracticeQuestions,
  practiceDay,
  practiceReminder,
  practiceStreak,
} from './pick-practice.util';
import { PracticeReason } from '@academyos/enums';

const now = new Date('2026-10-09T10:00:00Z');
const days = (count: number) => new Date(now.getTime() + count * 86_400_000);
const q = (id: string, ...tags: string[]) => ({ id, tags });
const card = (
  dueInDays: number,
  lastCorrect: boolean,
  box = 1,
): PracticeCardState => ({ box, dueAt: days(dueInDays), lastCorrect });

const pick = (
  pool: ReturnType<typeof q>[],
  cards: [string, PracticeCardState][] = [],
  weak: string[] = [],
  size = 8,
) =>
  pickPracticeQuestions({
    pool,
    cards: new Map(cards),
    weakTags: new Set(weak),
    size,
    now,
    seed: 's',
  });

describe('pickPracticeQuestions', () => {
  const twenty = Array.from({ length: 20 }, (_, index) => q(`n${index}`));

  it('من غير تاريخ: جلسة كاملة من الجديد', () => {
    const picks = pick(twenty);
    expect(picks).toHaveLength(8);
    expect(picks.every((item) => item.reason === PracticeReason.NEW)).toBe(
      true,
    );
    expect(new Set(picks.map((item) => item.id)).size).toBe(8);
  });

  it('اللي غلط فيه وحان وقته أول القايمة', () => {
    const picks = pick(
      [...twenty, q('wrong')],
      [['wrong', card(-1, false, 0)]],
    );
    expect(picks[0]).toEqual({ id: 'wrong', reason: PracticeReason.MISTAKE });
  });

  it('الغلط قبل المراجعة، والمراجعة قبل الجديد', () => {
    const picks = pick(
      [...twenty, q('ok'), q('bad')],
      [
        ['ok', card(-2, true)],
        ['bad', card(-1, false, 0)],
      ],
    );
    expect(picks.slice(0, 2).map((item) => item.reason)).toEqual([
      PracticeReason.MISTAKE,
      PracticeReason.REVIEW,
    ]);
    expect(picks[2].reason).toBe(PracticeReason.NEW);
  });

  it('اللي لسه ماحانش وقته مابيتاخدش طول ما فيه غيره', () => {
    const picks = pick([...twenty, q('later')], [['later', card(3, true)]]);
    expect(picks.map((item) => item.id)).not.toContain('later');
  });

  it('الجديد من باب ضعيف قبل الجديد العادي', () => {
    const picks = pick(
      [...twenty, q('weak1', 'نيوتن'), q('weak2', 'نيوتن')],
      [],
      ['نيوتن'],
    );
    expect(picks.slice(0, 2).map((item) => item.reason)).toEqual([
      PracticeReason.WEAK_TOPIC,
      PracticeReason.WEAK_TOPIC,
    ]);
  });

  it('المراجعة ليها سقف طول ما فيه جديد يملا الباقي', () => {
    const due = Array.from({ length: 12 }, (_, index) => q(`d${index}`));
    const picks = pick(
      [...due, ...twenty],
      due.map((item): [string, PracticeCardState] => [
        item.id,
        card(-1, false, 0),
      ]),
    );
    expect(
      picks.filter((item) => item.reason === PracticeReason.MISTAKE),
    ).toHaveLength(5);
    expect(
      picks.filter((item) => item.reason === PracticeReason.NEW),
    ).toHaveLength(3);
  });

  it('مفيش جديد: المراجعة بتاخد الجلسة كلها', () => {
    const due = Array.from({ length: 12 }, (_, index) => q(`d${index}`));
    const picks = pick(
      due,
      due.map((item): [string, PracticeCardState] => [
        item.id,
        card(-1, false, 0),
      ]),
    );
    expect(picks).toHaveLength(8);
  });

  it('خلّص البنك ومفيش مستحقّ: بياخد الأقرب استحقاقًا بدل «مفيش تدريب»', () => {
    const picks = pick(
      [q('a'), q('b'), q('c')],
      [
        ['a', card(5, true)],
        ['b', card(1, true)],
        ['c', card(3, true)],
      ],
    );
    expect(picks.map((item) => item.id)).toEqual(['b', 'c', 'a']);
  });

  it('بنك أصغر من الجلسة: كل اللي فيه، من غير تكرار', () => {
    expect(pick([q('a'), q('b')])).toHaveLength(2);
    expect(pick([])).toEqual([]);
  });

  it('نفس البذرة = نفس الاختيار', () => {
    expect(pick(twenty)).toEqual(pick(twenty));
  });
});

describe('nextCardState', () => {
  it('أول إجابة صح ← بعد يومين، والغلط ← بكرة', () => {
    expect(nextCardState(null, true, now)).toEqual({ box: 1, dueAt: days(2) });
    expect(nextCardState(null, false, now)).toEqual({ box: 0, dueAt: days(1) });
  });

  it('الصح بيبعد لحد آخر صندوق، والغلط بيرجّع للأول من أي مكان', () => {
    expect(nextCardState({ box: 3 }, true, now)).toEqual({
      box: 4,
      dueAt: days(16),
    });
    expect(nextCardState({ box: 4 }, true, now)).toEqual({
      box: 4,
      dueAt: days(16),
    });
    expect(nextCardState({ box: 4 }, false, now)).toEqual({
      box: 0,
      dueAt: days(1),
    });
  });
});

describe('اليوم والسلسلة', () => {
  it('اليوم بتوقيت القاهرة مش UTC', () => {
    expect(practiceDay(new Date('2026-07-01T23:00:00Z'), 'Africa/Cairo')).toBe(
      '2026-07-02',
    );
    expect(practiceDay(new Date('2026-07-01T10:00:00Z'), 'Africa/Cairo')).toBe(
      '2026-07-01',
    );
  });

  it('تلات أيام ورا بعض لحد النهارده', () => {
    expect(
      practiceStreak(['2026-10-07', '2026-10-08', '2026-10-09'], '2026-10-09'),
    ).toEqual({ current: 3, best: 3 });
  });

  it('لسه مادرّبش النهارده: السلسلة قايمة', () => {
    expect(
      practiceStreak(['2026-10-07', '2026-10-08'], '2026-10-09').current,
    ).toBe(2);
  });

  it('فوّت يوم كامل: اتصفّرت، والأفضل محفوظ', () => {
    expect(
      practiceStreak(
        ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-07'],
        '2026-10-09',
      ),
    ).toEqual({ current: 0, best: 3 });
  });

  it('من غير أي تدريب', () => {
    expect(practiceStreak([], '2026-10-09')).toEqual({ current: 0, best: 0 });
  });

  it('آخر سبع أيام بالترتيب وآخرها النهارده', () => {
    const week = lastDays('2026-10-09', 7);
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-10-03');
    expect(week[6]).toBe('2026-10-09');
  });
});

describe('practiceReminder', () => {
  const today = '2026-10-09';
  const remind = (...done: string[]) => practiceReminder(done, today, 3);

  it('اللي عمره ما درّب مابيتبعتلوش', () => {
    expect(remind()).toBeNull();
  });

  it('اللي درّب النهارده مابيتبعتلوش', () => {
    expect(remind('2026-10-08', '2026-10-09')).toBeNull();
  });

  it('درّب امبارح: السلسلة في خطر وبطولها', () => {
    expect(remind('2026-10-08')).toEqual({ kind: 'streak', streak: 1 });
    expect(remind('2026-10-06', '2026-10-07', '2026-10-08')).toEqual({
      kind: 'streak',
      streak: 3,
    });
  });

  it('وقف من يوم أو يومين: دعوة للرجوع بعدد أيام الغياب', () => {
    expect(remind('2026-10-07')).toEqual({ kind: 'comeback', idleDays: 1 });
    expect(remind('2026-10-05', '2026-10-06')).toEqual({
      kind: 'comeback',
      idleDays: 2,
    });
  });

  it('بعد المهلة بيقف — مفيش بريد رابع', () => {
    expect(remind('2026-10-05')).toBeNull();
    expect(remind('2026-09-01', '2026-09-02')).toBeNull();
  });
});
