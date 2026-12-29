import { PaperAnswerScript } from '@academyos/enums';

export const BANK_FOLDER_LIMITS = { perPlatform: 200, nameMax: 120 } as const;
export const EXAM_BANKS_MAX = 30;
export const EXAM_LESSONS_MAX = 60;

export const EXAM_STATS_MIN_SAMPLE = 10;

export const QUESTION_TEXT_MAX = 2000;
export const QUESTION_OPTION_MAX = 500;
export const QUESTION_OPTIONS_MIN = 2;
export const QUESTION_OPTIONS_MAX = 6;
export const QUESTION_RUBRIC_MAX = 8;
export const QUESTION_TAGS_MAX = 10;
export const QUESTION_SCORE_MAX = 100;

export const QUESTION_IMPORT_MAX_ROWS = 2000;

export const EXAM_FORMS_MAX = 10;
export const EXAM_QUESTIONS_MAX = 200;

export const ESSAY_ANSWER_MAX = 2000;
export const ESSAY_ANSWER_MIN = 3;

export const EXAM_SUBMIT_GRACE_MS = 20_000;

export const AI_GRADING_BATCH = 20;
export const AI_GRADING_MIN_CONFIDENCE = 0.7;
export const AI_GRADING_MONTHLY_CAP = 5000;

export const PRACTICE_SESSION_SIZE = 8;

export const PRACTICE_INTERVAL_DAYS = [1, 2, 4, 8, 16] as const;

export const PRACTICE_REMIND_DAYS = 3;

export const PRACTICE_REVIEW_SHARE = 0.625;

export const PAPER_PAGES_MAX = 4;
export const PAPER_ESSAY_LINES_DEFAULT = 6;
export const PAPER_ESSAY_LINES_MAX = 20;
export const PAPER_SCAN_PDF_PAGES_MAX = 400;
export const PAPER_SCAN_REGISTER_MAX = 50;
export const PAPER_CROP_PX_PER_MM = 8;
export const PAPER_SCAN_RETENTION_DAYS = 90;

export const EXAM_FOLLOW_UP_BELOW = 0.6;
export const EXAM_FOLLOW_UP_DROP = 0.15;

export const PAPER_BLANK_SHEETS_MAX = 200;
export const PAPER_SCAN_LINK_TTL_MS = 12 * 60 * 60 * 1000;

export const PAPER_AI_AUTO_SCRIPTS: readonly PaperAnswerScript[] = [PaperAnswerScript.EN, PaperAnswerScript.DIGITS];
export const PAPER_AI_AUTO_CONFIDENCE = 0.85;
export const PAPER_AI_AUDIT_RATE = 0.05;
export const PAPER_AI_BATCH = 8;
