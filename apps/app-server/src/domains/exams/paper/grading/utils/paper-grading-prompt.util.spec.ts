import { Types } from 'mongoose';
import { FormQuestion } from '../../../exams/schemas/exam-form.schema';
import {
  buildPaperGradingPrompt,
  paperNeedsReview,
  parsePaperGradingReply,
} from './paper-grading-prompt.util';
import { PaperAnswerScript, QuestionDifficulty, QuestionType, RubricState } from '@academyos/enums';

const question = {
  _id: new Types.ObjectId(),
  source: new Types.ObjectId(),
  type: QuestionType.ESSAY,
  difficulty: QuestionDifficulty.HARD,
  score: 3,
  text: 'اشرح قانون نيوتن الثاني',
  options: [],
  correctOption: null,
  correctBoolean: null,
  modelAnswer: 'F = ma',
  rubric: [
    { _id: new Types.ObjectId(), text: 'العلاقة', score: 2 },
    { _id: new Types.ObjectId(), text: 'الصيغة', score: 1 },
  ],
  explanation: null,
  tags: [],
} as unknown as FormQuestion;

describe('buildPaperGradingPrompt', () => {
  it('names the image ids, the rubric and the script, and has no backtick', () => {
    const prompt = buildPaperGradingPrompt(
      question,
      [1, 2, 3],
      PaperAnswerScript.EN,
    );
    expect(prompt).toContain('من 1 إلى 3');
    expect(prompt).toContain('2) الصيغة');
    expect(prompt).toContain('mostly in English');
    expect(prompt).not.toContain('`');
  });
});

describe('parsePaperGradingReply', () => {
  it('keeps the read text, marks unreadable answers, and drops broken rows', () => {
    const reply = {
      r: [
        { id: 1, t: ' F = m a ', u: false, p: ['m', 'p'], c: 0.92, w: 'جيد' },
        { id: 2, t: '؟؟', u: true, c: 0.9 },
        { id: 3, t: 'x', p: ['m'], c: 0.9 },
        { id: 9, t: 'غريب', p: ['m', 'm'], c: 1 },
        { id: 1, t: 'مكرّر', p: ['x', 'x'], c: 1 },
      ],
    };
    const result = parsePaperGradingReply(reply, question, [1, 2, 3]);
    expect(result.get(1)).toMatchObject({
      read: 'F = m a',
      unreadable: false,
      marks: [RubricState.MET, RubricState.PARTIAL],
      confidence: 0.92,
    });
    expect(result.get(2)).toMatchObject({
      unreadable: true,
      marks: null,
      confidence: 0,
    });
    expect(result.has(3)).toBe(false);
    expect(result.has(9)).toBe(false);
  });

  it('ignores a reply that is not the expected shape', () => {
    expect(parsePaperGradingReply('نصّ', question, [1]).size).toBe(0);
    expect(parsePaperGradingReply({ r: 'x' }, question, [1]).size).toBe(0);
  });
});

describe('paperNeedsReview', () => {
  const sure = { unreadable: false, confidence: 0.95 };
  it('auto-accepts confident English and digits, except the audit sample', () => {
    expect(paperNeedsReview(PaperAnswerScript.EN, sure, 0.5)).toBe(false);
    expect(paperNeedsReview(PaperAnswerScript.DIGITS, sure, 0.5)).toBe(false);
    expect(paperNeedsReview(PaperAnswerScript.EN, sure, 0.01)).toBe(true);
  });
  it('always sends Arabic, mixed, unsure and unreadable answers to a person', () => {
    expect(paperNeedsReview(PaperAnswerScript.AR, sure, 0.5)).toBe(true);
    expect(paperNeedsReview(PaperAnswerScript.MIXED, sure, 0.5)).toBe(true);
    expect(
      paperNeedsReview(
        PaperAnswerScript.EN,
        { unreadable: false, confidence: 0.7 },
        0.5,
      ),
    ).toBe(true);
    expect(
      paperNeedsReview(
        PaperAnswerScript.EN,
        { unreadable: true, confidence: 0.99 },
        0.5,
      ),
    ).toBe(true);
  });
});
