import { Types } from 'mongoose';
import { FormQuestion } from '../../exams/schemas/exam-form.schema';
import {
  buildEssayGradingPrompt,
  parseEssayGradingReply,
} from './essay-grading-prompt.util';
import { QuestionDifficulty, QuestionType, RubricState } from '@academyos/enums';

const question = (rubric: number): FormQuestion => ({
  _id: new Types.ObjectId(),
  source: new Types.ObjectId(),
  type: QuestionType.ESSAY,
  difficulty: QuestionDifficulty.MEDIUM,
  score: 4,
  text: 'اشرح قانون نيوتن الثاني',
  options: [],
  correctOption: null,
  correctBoolean: null,
  modelAnswer: 'القوة تساوي الكتلة في العجلة',
  rubric: Array.from({ length: rubric }, (_, index) => ({
    _id: new Types.ObjectId(),
    text: `نقطة ${index + 1}`,
    score: 2,
  })),
  explanation: null,
  tags: [],
});

describe('parseEssayGradingReply', () => {
  it('بيقرا حالات النقاط', () => {
    const parsed = parseEssayGradingReply(
      { r: [{ id: 1, p: ['m', 'P'], c: 0.9, w: 'ذكر العلاقة' }] },
      question(2),
      [1],
    );
    expect(parsed.get(1)).toEqual({
      marks: [RubricState.MET, RubricState.PARTIAL],
      fraction: null,
      confidence: 0.9,
      reason: 'ذكر العلاقة',
    });
  });

  it('عدد نقاط غلط أو حالة مش معروفة = العنصر بيتشال', () => {
    const reply = {
      r: [
        { id: 1, p: ['m'], c: 1 },
        { id: 2, p: ['m', 'full'], c: 1 },
        { id: 3, p: ['x', 'x'], c: 1 },
      ],
    };
    const parsed = parseEssayGradingReply(reply, question(2), [1, 2, 3]);
    expect([...parsed.keys()]).toEqual([3]);
  });

  it('id مش من الدفعة أو مكرّر مابيتقبلش', () => {
    const reply = {
      r: [
        { id: 9, p: ['m', 'm'], c: 1 },
        { id: 1, p: ['m', 'm'], c: 1 },
        { id: 1, p: ['x', 'x'], c: 1 },
      ],
    };
    const parsed = parseEssayGradingReply(reply, question(2), [1]);
    expect(parsed.size).toBe(1);
    expect(parsed.get(1)?.marks).toEqual([RubricState.MET, RubricState.MET]);
  });

  it('من غير نقاط: النسبة بتتقصّ بين صفر وواحد', () => {
    const parsed = parseEssayGradingReply(
      {
        r: [
          { id: 1, f: 3, c: 2 },
          { id: 2, f: -1 },
          { id: 3, f: 'كتير' },
        ],
      },
      question(0),
      [1, 2, 3],
    );
    expect(parsed.get(1)).toMatchObject({ fraction: 1, confidence: 1 });
    expect(parsed.get(2)).toMatchObject({ fraction: 0, confidence: 0 });
    expect(parsed.has(3)).toBe(false);
  });

  it('ردّ مش بالشكل المتوقّع = فاضي', () => {
    expect(parseEssayGradingReply(null, question(2), [1]).size).toBe(0);
    expect(parseEssayGradingReply({ r: 'ok' }, question(2), [1]).size).toBe(0);
  });
});

describe('buildEssayGradingPrompt', () => {
  it('السؤال مرّة والإجابات كلها، ومن غير بصمات', () => {
    const prompt = buildEssayGradingPrompt(question(2), [
      { id: 1, text: 'إجابة أ' },
      { id: 2, text: 'إجابة ب' },
    ]);
    expect(prompt.match(/اشرح قانون نيوتن الثاني/g)).toHaveLength(1);
    expect(prompt).toContain('"t":"إجابة ب"');
    expect(prompt).toContain('1) نقطة 1');
  });
});
