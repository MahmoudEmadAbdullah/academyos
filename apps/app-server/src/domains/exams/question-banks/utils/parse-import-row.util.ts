import { QuestionDraft } from './normalize-question.util';
import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export interface ImportRow {
  row?: number;
  type?: string | null;
  difficulty?: string | null;
  score?: string | null;
  text?: string | null;
  options?: Array<string | null> | null;
  answer?: string | null;
  rubric?: string | null;
  tags?: string | null;
  explanation?: string | null;
}

export const fold = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFKC')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const toNumber = (value: unknown): number =>
  Number(
    String(value ?? '')
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
      .replace('٫', '.')
      .trim(),
  );

const TYPES: Record<string, QuestionType> = {
  اختياري: QuestionType.MCQ,
  'اختيار من متعدد': QuestionType.MCQ,
  mcq: QuestionType.MCQ,
  choice: QuestionType.MCQ,
  'صح وغلط': QuestionType.TRUE_FALSE,
  'صح او غلط': QuestionType.TRUE_FALSE,
  'صح/غلط': QuestionType.TRUE_FALSE,
  'صح وخطا': QuestionType.TRUE_FALSE,
  'true/false': QuestionType.TRUE_FALSE,
  true_false: QuestionType.TRUE_FALSE,
  مقالي: QuestionType.ESSAY,
  essay: QuestionType.ESSAY,
};
const DIFFICULTIES: Record<string, QuestionDifficulty> = {
  سهل: QuestionDifficulty.EASY,
  easy: QuestionDifficulty.EASY,
  متوسط: QuestionDifficulty.MEDIUM,
  medium: QuestionDifficulty.MEDIUM,
  صعب: QuestionDifficulty.HARD,
  hard: QuestionDifficulty.HARD,
};
const TRUE_WORDS = new Set(['صح', 'صحيح', 'true', 't', 'yes', '1']);
const FALSE_WORDS = new Set(['غلط', 'خطا', 'خاطئ', 'false', 'f', 'no', '0']);

export function parseImportRow(row: ImportRow): QuestionDraft {
  const type = TYPES[fold(row.type)];
  const options = (row.options ?? []).map((item) => String(item ?? '').trim());
  const answer = String(row.answer ?? '').trim();

  const draft: QuestionDraft = {
    type,
    difficulty: DIFFICULTIES[fold(row.difficulty)],
    score: toNumber(row.score),
    text: row.text ?? '',
    explanation: row.explanation ?? '',
    tags: String(row.tags ?? '').split(/[,،]/),
  };

  if (type === QuestionType.MCQ) {
    const byNumber = toNumber(answer);
    const byText = options.findIndex(
      (item) => item && fold(item) === fold(answer),
    );
    draft.options = options;
    draft.correctIndex =
      Number.isInteger(byNumber) && byNumber >= 1 ? byNumber - 1 : byText;
  }

  if (type === QuestionType.TRUE_FALSE) {
    const word = fold(answer);
    draft.correctBoolean = TRUE_WORDS.has(word)
      ? true
      : FALSE_WORDS.has(word)
        ? false
        : undefined;
  }

  if (type === QuestionType.ESSAY) {
    draft.modelAnswer = answer;
    draft.rubric = String(row.rubric ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const at = line.lastIndexOf('=');
        return at < 0
          ? { text: line, score: NaN }
          : { text: line.slice(0, at), score: toNumber(line.slice(at + 1)) };
      });
  }

  return draft;
}
