import { Types } from 'mongoose';
import { QUESTION_OPTION_MAX, QUESTION_OPTIONS_MAX, QUESTION_OPTIONS_MIN, QUESTION_RUBRIC_MAX, QUESTION_SCORE_MAX, QUESTION_TAGS_MAX, QUESTION_TEXT_MAX } from 'src/shared/constants';
import { QuestionContent } from '../schemas/question.schema';
import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export interface QuestionDraft {
  type?: unknown;
  difficulty?: unknown;
  score?: unknown;
  text?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  correctBoolean?: unknown;
  modelAnswer?: unknown;
  rubric?: unknown;
  explanation?: unknown;
  tags?: unknown;
}

export type NormalizedQuestion = QuestionContent & { textKey: string };

const clean = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

export const textKeyOf = (text: string): string =>
  text
    .normalize('NFKC')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();

export function normalizeQuestion(draft: QuestionDraft): {
  question?: NormalizedQuestion;
  errors: string[];
} {
  const errors: string[] = [];

  const type = Object.values(QuestionType).find((item) => item === draft.type);
  if (!type) errors.push('نوع السؤال غير معروف');

  const difficulty = Object.values(QuestionDifficulty).find(
    (item) => item === draft.difficulty,
  );
  if (!difficulty) errors.push('مستوى السؤال غير معروف');

  const text = clean(draft.text);
  if (!text) errors.push('نص السؤال مطلوب');
  else if (text.length > QUESTION_TEXT_MAX)
    errors.push(`نص السؤال أطول من ${QUESTION_TEXT_MAX} حرف`);

  let score =
    typeof draft.score === 'number' ? draft.score : Number(draft.score);

  const content: Pick<
    QuestionContent,
    'options' | 'correctOption' | 'correctBoolean' | 'modelAnswer' | 'rubric'
  > = {
    options: [],
    correctOption: null,
    correctBoolean: null,
    modelAnswer: null,
    rubric: [],
  };

  if (type === QuestionType.MCQ) {
    const raw = Array.isArray(draft.options) ? draft.options.map(clean) : [];
    const correctIndex = Number(draft.correctIndex);
    const texts = raw.filter(Boolean);

    if (texts.length < QUESTION_OPTIONS_MIN)
      errors.push(
        `يحتاج سؤال الاختيار من متعدّد إلى ${QUESTION_OPTIONS_MIN} اختيارات على الأقل`,
      );
    if (texts.length > QUESTION_OPTIONS_MAX)
      errors.push(`الحدّ الأقصى للاختيارات ${QUESTION_OPTIONS_MAX}`);
    if (texts.some((item) => item.length > QUESTION_OPTION_MAX))
      errors.push('أحد الاختيارات أطول من الحدّ المسموح');
    if (new Set(texts.map(textKeyOf)).size !== texts.length)
      errors.push('يوجد اختياران بالنص نفسه');

    if (
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      !raw[correctIndex]
    ) {
      errors.push('حدّد الاختيار الصحيحيح');
    } else {
      content.options = texts.map((item) => ({
        _id: new Types.ObjectId(),
        text: item,
      }));
      content.correctOption =
        content.options[raw.slice(0, correctIndex).filter(Boolean).length]._id;
    }
  }

  if (type === QuestionType.TRUE_FALSE) {
    if (typeof draft.correctBoolean !== 'boolean')
      errors.push('حدّد الإجابة: صح أم خطأ');
    else content.correctBoolean = draft.correctBoolean;
  }

  if (type === QuestionType.ESSAY) {
    content.modelAnswer = clean(draft.modelAnswer) || null;

    const rows = Array.isArray(draft.rubric)
      ? (draft.rubric as Array<{ text?: unknown; score?: unknown }>)
      : [];
    for (const row of rows) {
      const pointText = clean(row?.text);
      const pointScore = Number(row?.score);
      if (!pointText && !row?.score) continue;
      if (!pointText || !Number.isFinite(pointScore) || pointScore <= 0) {
        errors.push('كل نقطة تصحيح تحتاج إلى نص ودرجة موجبة');
        continue;
      }
      content.rubric.push({
        _id: new Types.ObjectId(),
        text: pointText.slice(0, QUESTION_OPTION_MAX),
        score: pointScore,
      });
    }
    if (content.rubric.length > QUESTION_RUBRIC_MAX)
      errors.push(`الحدّ الأقصى لنقاط التصحيح ${QUESTION_RUBRIC_MAX}`);

    if (!content.modelAnswer && !content.rubric.length)
      errors.push('يحتاج السؤال المقالي إلى إجابة نموذجية أو نقاط تصحيح');
    if (content.rubric.length)
      score = content.rubric.reduce((sum, point) => sum + point.score, 0);
  }

  if (!Number.isFinite(score) || score <= 0)
    errors.push('يجب أن تكون الدرجة رقمًا موجبًا');
  else if (score > QUESTION_SCORE_MAX)
    errors.push(`الحدّ الأقصى لدرجة السؤال ${QUESTION_SCORE_MAX}`);

  const tags = [
    ...new Set(
      (Array.isArray(draft.tags) ? draft.tags : [])
        .map(clean)
        .filter(Boolean)
        .map((tag) => tag.slice(0, 40)),
    ),
  ].slice(0, QUESTION_TAGS_MAX);

  if (errors.length || !type || !difficulty) return { errors };

  return {
    errors,
    question: {
      type,
      difficulty,
      score: Math.round(score * 100) / 100,
      text,
      ...content,
      explanation: clean(draft.explanation).slice(0, QUESTION_TEXT_MAX) || null,
      tags,
      textKey: textKeyOf(text),
    },
  };
}
