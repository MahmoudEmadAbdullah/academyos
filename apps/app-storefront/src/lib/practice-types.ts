import type { EnumKey, PracticeReason as PracticeReasonEnum } from '@academyos/enums';

export type PracticeReason = EnumKey<typeof PracticeReasonEnum>;

export interface PracticeItem {
  question: string;
  type: 'MCQ' | 'TRUE_FALSE';
  reason: PracticeReason;
  text: string;
  options: { _id: string; text: string }[];
  tags: string[];
  answered: boolean;
  answerOption: string | null;
  answerBoolean: boolean | null;
  correct: boolean | null;
  correctOption: string | null;
  correctBoolean: boolean | null;
  explanation: string | null;
}

export interface PracticeSession {
  day: string;
  items: PracticeItem[];
  answered: number;
  correct: number;
  completed: boolean;
}

export interface PracticeStreak {
  current: number;
  best: number;
}

export interface PracticeOverview {
  available: boolean;
  day: string;
  today: PracticeSession | null;
  streak: PracticeStreak;
  week: { day: string; done: boolean }[];
  totals: { answered: number; correct: number; questions: number; mastered: number; due: number };
  topics: { tag: string; answered: number; percent: number }[];
}

export const ITEM_FIELDS = `
  question type reason text tags answered answerOption answerBoolean
  correct correctOption correctBoolean explanation
  options { _id text }
`;

export const SESSION_FIELDS = `day answered correct completed items { ${ITEM_FIELDS} }`;
