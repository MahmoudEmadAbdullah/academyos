import { PAPER_ESSAY_LINES_DEFAULT, PAPER_ESSAY_LINES_MAX, PAPER_PAGES_MAX } from 'src/shared/constants';
import { Point } from './homography.util';
import { SHEET_CODE_BITS } from './sheet-code.util';
import { STUDENT_CODE_LENGTH } from './student-code.util';
import { QuestionType } from '@academyos/enums';

export const PAPER_LAYOUT_VERSION = 1;

export const PAGE = { width: 210, height: 297 } as const;
export const MARKER_SIZE = 8;
export const MARKER_CENTERS: Point[] = [
  { x: 14, y: 14 },
  { x: 196, y: 14 },
  { x: 196, y: 283 },
  { x: 14, y: 283 },
];

const CONTENT_LEFT = 22;
const CONTENT_RIGHT = 188;
const CONTENT_TOP = 46;
const CONTENT_BOTTOM = 272;

export const CODE_CELL = 4;
const CODE_PITCH = 5;
const CODE_COLUMNS = 24;
const CODE_LEFT =
  PAGE.width / 2 - (CODE_COLUMNS * CODE_PITCH - (CODE_PITCH - CODE_CELL)) / 2;
const CODE_TOP = 28;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const CODE_CELLS: Rect[] = Array.from(
  { length: SHEET_CODE_BITS },
  (_, i) => ({
    x: CODE_LEFT + (i % CODE_COLUMNS) * CODE_PITCH,
    y: CODE_TOP + Math.floor(i / CODE_COLUMNS) * CODE_PITCH,
    w: CODE_CELL,
    h: CODE_CELL,
  }),
);

export const NAME_BOX: Rect = { x: 104, y: 17.5, w: 84, h: 9 };

export const STUDENT_CODE_BAND = 44;
const CODE_GRID_TOP = CONTENT_TOP + 5;
const CODE_ROW = 6;
const CODE_DIGIT_PITCH = 6.5;
const CODE_ROW_LABEL = 6;
export const STUDENT_CODE_AREA: Rect = {
  x: CONTENT_LEFT,
  y: CONTENT_TOP,
  w: CONTENT_RIGHT - CONTENT_LEFT,
  h: STUDENT_CODE_BAND - 3,
};
export const STUDENT_CODE_WRITE_BOXES: Rect[] = Array.from(
  { length: STUDENT_CODE_LENGTH },
  (_, i) => ({
    x: CONTENT_LEFT + i * 9,
    y: CODE_GRID_TOP + 10,
    w: 8,
    h: 10,
  }),
);

export const STUDENT_CODE_ROWS: LayoutBubbleRow[] = Array.from(
  { length: STUDENT_CODE_LENGTH },
  (_, i) => {
    const y = CODE_GRID_TOP + i * CODE_ROW;
    return {
      question: `digit:${i}`,
      number: i + 1,
      x: CONTENT_RIGHT,
      y,
      choices: Array.from({ length: 10 }, (_, digit) => ({
        value: String(digit),
        label: String(digit),
        cx:
          CONTENT_RIGHT -
          CODE_ROW_LABEL -
          CODE_DIGIT_PITCH / 2 -
          digit * CODE_DIGIT_PITCH,
        cy: y + CODE_ROW / 2,
      })),
    };
  },
);

const BUBBLE_COLUMNS = 3;
const COLUMN_WIDTH = (CONTENT_RIGHT - CONTENT_LEFT) / BUBBLE_COLUMNS;
export const BUBBLE_ROW_HEIGHT = 7.5;
const ROW_HEIGHT = BUBBLE_ROW_HEIGHT;
const NUMBER_WIDTH = 10;
const CHOICE_PITCH = 7;
export const BUBBLE_RADIUS = 2.5;

const BOX_LABEL = 5;
const BOX_LINE = 8;
const BOX_MIN = 12;
const BLOCK_GAP = 6;
const BOX_GAP = 4;

export const MCQ_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'] as const;

export interface LayoutChoice {
  value: string;
  label: string;
  cx: number;
  cy: number;
}

export interface LayoutBubbleRow {
  question: string;
  number: number;
  x: number;
  y: number;
  choices: LayoutChoice[];
}

export interface LayoutBox extends Rect {
  question: string;
  number: number;
  lines: number;
}

export interface LayoutPage {
  bubbles: LayoutBubbleRow[];
  boxes: LayoutBox[];
}

export interface PaperLayout {
  version: number;
  pages: LayoutPage[];
}

export interface LayoutQuestion {
  _id: unknown;
  type: QuestionType;
  options?: Array<{ _id: unknown }>;
}

export class PaperLayoutError extends Error {}

export function layoutPaperSheet(
  questions: LayoutQuestion[],
  essayLines = PAPER_ESSAY_LINES_DEFAULT,
  options: { studentCode?: boolean } = {},
): PaperLayout {
  const lines = Math.min(
    Math.max(Math.round(essayLines), 1),
    PAPER_ESSAY_LINES_MAX,
  );
  const numbered = questions.map((question, index) => ({
    question,
    number: index + 1,
  }));
  const bubbles = numbered.filter(
    ({ question }) => question.type !== QuestionType.ESSAY,
  );
  const essays = numbered.filter(
    ({ question }) => question.type === QuestionType.ESSAY,
  );

  const pages: LayoutPage[] = [];
  let b = 0;
  let e = 0;

  while (b < bubbles.length || e < essays.length) {
    if (pages.length === PAPER_PAGES_MAX) {
      throw new PaperLayoutError(
        `لا تتّسع الإجابات في ${PAPER_PAGES_MAX} صفحات`,
      );
    }
    const page: LayoutPage = { bubbles: [], boxes: [] };
    let y =
      CONTENT_TOP +
      (options.studentCode && !pages.length ? STUDENT_CODE_BAND : 0);

    if (b < bubbles.length) {
      const rowsFree = Math.floor((CONTENT_BOTTOM - y) / ROW_HEIGHT);
      const take = Math.min(bubbles.length - b, rowsFree * BUBBLE_COLUMNS);
      const rows = Math.ceil(take / BUBBLE_COLUMNS);

      for (let k = 0; k < take; k++) {
        const { question, number } = bubbles[b + k];
        const right = CONTENT_RIGHT - Math.floor(k / rows) * COLUMN_WIDTH;
        const top = y + (k % rows) * ROW_HEIGHT;
        page.bubbles.push({
          question: String(question._id),
          number,
          x: right,
          y: top,
          choices: choicesOf(question, right, top),
        });
      }
      b += take;
      y += rows * ROW_HEIGHT + BLOCK_GAP;
    }

    const boxHeight = Math.max(BOX_MIN, lines * BOX_LINE);
    while (
      b === bubbles.length &&
      e < essays.length &&
      y + BOX_LABEL + boxHeight <= CONTENT_BOTTOM
    ) {
      const { question, number } = essays[e];
      page.boxes.push({
        question: String(question._id),
        number,
        lines,
        x: CONTENT_LEFT,
        y: y + BOX_LABEL,
        w: CONTENT_RIGHT - CONTENT_LEFT,
        h: boxHeight,
      });
      e += 1;
      y += BOX_LABEL + boxHeight + BOX_GAP;
    }

    pages.push(page);
  }

  return {
    version: PAPER_LAYOUT_VERSION,
    pages: pages.length ? pages : [{ bubbles: [], boxes: [] }],
  };
}

function choicesOf(
  question: LayoutQuestion,
  right: number,
  top: number,
): LayoutChoice[] {
  const cy = top + ROW_HEIGHT / 2;
  const at = (i: number) =>
    right - NUMBER_WIDTH - CHOICE_PITCH / 2 - i * CHOICE_PITCH;

  if (question.type === QuestionType.TRUE_FALSE) {
    return [
      { value: 'true', label: 'ص', cx: at(0), cy },
      { value: 'false', label: 'خ', cx: at(1), cy },
    ];
  }
  return (question.options ?? [])
    .slice(0, MCQ_LABELS.length)
    .map((option, i) => ({
      value: String(option._id),
      label: MCQ_LABELS[i],
      cx: at(i),
      cy,
    }));
}
