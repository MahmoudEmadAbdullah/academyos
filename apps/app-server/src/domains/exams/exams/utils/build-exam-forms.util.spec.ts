import { PoolQuestion, buildExamForms } from './build-exam-forms.util';
import { QuestionDifficulty as D, QuestionType as T } from '@academyos/enums';

const seeded =
  (seed = 1) =>
  () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };

const pool = (spec: Array<[T, D, number]>): PoolQuestion[] =>
  spec.flatMap(([type, difficulty, count]) =>
    Array.from({ length: count }, (_, index) => ({
      id: `${type}-${difficulty}-${index}`,
      type,
      difficulty,
    })),
  );

const SLOTS = [
  { type: T.MCQ, difficulty: D.EASY, count: 3 },
  { type: T.MCQ, difficulty: D.HARD, count: 2 },
  { type: T.ESSAY, difficulty: D.MEDIUM, count: 1 },
];

describe('buildExamForms', () => {
  it('كل نموذج بياخد نفس العدد من كل خانة', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 12],
      [T.MCQ, D.HARD, 8],
      [T.ESSAY, D.MEDIUM, 4],
    ]);
    const { forms, shortages } = buildExamForms(bank, SLOTS, 4, seeded());

    expect(shortages).toEqual([]);
    expect(forms).toHaveLength(4);
    for (const form of forms) {
      expect(form).toHaveLength(6);
      expect(new Set(form).size).toBe(6);
      expect(form.filter((id) => id.startsWith('mcq-easy')).length).toBe(3);
      expect(form.filter((id) => id.startsWith('mcq-hard')).length).toBe(2);
      expect(form.filter((id) => id.startsWith('essay-medium')).length).toBe(1);
    }
  });

  it('بنك كفاية = مفيش سؤال مشترك بين النماذج', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 12],
      [T.MCQ, D.HARD, 8],
      [T.ESSAY, D.MEDIUM, 4],
    ]);
    const { forms, overlap } = buildExamForms(bank, SLOTS, 4, seeded());

    expect(new Set(forms.flat()).size).toBe(24);
    expect(overlap).toBe(0);
  });

  it('بنك صغير = التداخل بيتوزّع بالتساوي', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 4],
      [T.MCQ, D.HARD, 2],
      [T.ESSAY, D.MEDIUM, 1],
    ]);
    const { forms, overlap } = buildExamForms(bank, SLOTS, 4, seeded());

    const uses = new Map<string, number>();
    for (const id of forms.flat()) uses.set(id, (uses.get(id) ?? 0) + 1);

    const easy = [...uses]
      .filter(([id]) => id.startsWith('mcq-easy'))
      .map(([, count]) => count);
    expect(easy).toEqual([3, 3, 3, 3]);
    expect(overlap).toBeGreaterThan(0);
  });

  it('خانة ناقصة بتوقّف التوليد وتقول ناقص إيه', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 12],
      [T.MCQ, D.HARD, 1],
    ]);
    const { forms, shortages } = buildExamForms(bank, SLOTS, 2, seeded());

    expect(forms).toEqual([]);
    expect(shortages).toEqual([
      { type: T.MCQ, difficulty: D.HARD, count: 2, available: 1 },
      { type: T.ESSAY, difficulty: D.MEDIUM, count: 1, available: 0 },
    ]);
  });

  it('نموذج واحد حالة عادية', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 3],
      [T.MCQ, D.HARD, 2],
      [T.ESSAY, D.MEDIUM, 1],
    ]);
    const { forms, overlap } = buildExamForms(bank, SLOTS, 1, seeded());

    expect(forms).toHaveLength(1);
    expect(forms[0]).toHaveLength(6);
    expect(overlap).toBe(0);
  });

  it('نفس البذرة نفس النماذج', () => {
    const bank = pool([
      [T.MCQ, D.EASY, 12],
      [T.MCQ, D.HARD, 8],
      [T.ESSAY, D.MEDIUM, 4],
    ]);
    expect(buildExamForms(bank, SLOTS, 3, seeded(7))).toEqual(
      buildExamForms(bank, SLOTS, 3, seeded(7)),
    );
  });
});

describe('buildExamForms — أكتر من بنك وأي مستوى', () => {
  const ofBank = (
    bank: string,
    type: T,
    difficulty: D,
    count: number,
  ): PoolQuestion[] =>
    Array.from({ length: count }, (_, index) => ({
      id: `${bank}-${type}-${difficulty}-${index}`,
      type,
      difficulty,
      bank,
    }));
  const twoBanks = [
    ...ofBank('a', T.MCQ, D.EASY, 6),
    ...ofBank('a', T.MCQ, D.HARD, 4),
    ...ofBank('b', T.MCQ, D.EASY, 5),
    ...ofBank('b', T.TRUE_FALSE, D.MEDIUM, 6),
  ];

  it('عدد لكل بنك: كل خانة بتسحب من بنكها بس', () => {
    const built = buildExamForms(
      twoBanks,
      [
        { type: T.MCQ, difficulty: null, bank: 'a', count: 4 },
        { type: T.MCQ, difficulty: null, bank: 'b', count: 3 },
      ],
      2,
    );
    expect(built.shortages).toEqual([]);
    for (const form of built.forms) {
      expect(form.slice(0, 4).every((id) => id.startsWith('a-'))).toBe(true);
      expect(form.slice(4).every((id) => id.startsWith('b-'))).toBe(true);
    }
  });

  it('مخلوط من البنكين بأي مستوى', () => {
    const built = buildExamForms(
      twoBanks,
      [{ type: T.MCQ, difficulty: null, count: 12 }],
      1,
    );
    expect(built.forms[0]).toHaveLength(12);
    expect(new Set(built.forms[0].map((id) => id[0]))).toEqual(
      new Set(['a', 'b']),
    );
  });

  it('السؤال مابيتكرّرش جوّه النموذج والخانة الدقيقة قبل العامّة', () => {
    const built = buildExamForms(
      twoBanks,
      [
        { type: T.MCQ, difficulty: null, count: 9 },
        { type: T.MCQ, difficulty: D.EASY, bank: 'a', count: 6 },
      ],
      1,
    );
    expect(built.shortages).toEqual([]);
    expect(new Set(built.forms[0]).size).toBe(15);
  });

  it('النقص بيتحسب بعد اللي الخانات الأدقّ أخدته', () => {
    const built = buildExamForms(
      twoBanks,
      [
        { type: T.MCQ, difficulty: D.EASY, count: 10 },
        { type: T.MCQ, difficulty: null, count: 6 },
      ],
      1,
    );
    expect(built.shortages).toEqual([
      { type: T.MCQ, difficulty: null, count: 6, available: 5 },
    ]);
  });
});
