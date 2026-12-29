import { PRACTICE_INTERVAL_DAYS, PRACTICE_REVIEW_SHARE } from 'src/shared/constants';
import { PracticeReason } from '@academyos/enums';

export interface PracticeCandidate {
  id: string;
  tags: string[];
}

export interface PracticeCardState {
  box: number;
  dueAt: Date;
  lastCorrect: boolean;
}

export interface PracticePick {
  id: string;
  reason: PracticeReason;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function seededOrder(seed: string, id: string): number {
  let hash = 2166136261;
  for (const char of `${seed}:${id}`) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickPracticeQuestions(input: {
  pool: PracticeCandidate[];
  cards: Map<string, PracticeCardState>;
  weakTags: ReadonlySet<string>;
  size: number;
  now: Date;
  seed: string;
}): PracticePick[] {
  const { pool, cards, weakTags, size, now, seed } = input;
  const shuffled = [...pool].sort(
    (a, b) => seededOrder(seed, a.id) - seededOrder(seed, b.id),
  );

  const mistakes: PracticeCandidate[] = [];
  const reviews: PracticeCandidate[] = [];
  const weak: PracticeCandidate[] = [];
  const fresh: PracticeCandidate[] = [];
  const later: PracticeCandidate[] = [];

  for (const question of shuffled) {
    const card = cards.get(question.id);
    if (!card)
      (question.tags.some((tag) => weakTags.has(tag)) ? weak : fresh).push(
        question,
      );
    else if (card.dueAt.getTime() > now.getTime()) later.push(question);
    else (card.lastCorrect ? reviews : mistakes).push(question);
  }

  const byDue = (a: PracticeCandidate, b: PracticeCandidate) =>
    cards.get(a.id)!.dueAt.getTime() - cards.get(b.id)!.dueAt.getTime();
  mistakes.sort(byDue);
  reviews.sort(byDue);
  later.sort(byDue);

  const unseen = weak.length + fresh.length;
  const reviewCap =
    unseen >= size
      ? Math.round(size * PRACTICE_REVIEW_SHARE)
      : Math.max(size - unseen, 0);

  const picks: PracticePick[] = [];
  const take = (
    from: PracticeCandidate[],
    reason: PracticeReason,
    limit: number,
  ) => {
    for (const question of from) {
      if (picks.length >= limit) return;
      picks.push({ id: question.id, reason });
    }
  };

  take(
    mistakes,
    PracticeReason.MISTAKE,
    Math.min(size, Math.max(reviewCap, 0)),
  );
  take(reviews, PracticeReason.REVIEW, Math.min(size, Math.max(reviewCap, 0)));
  take(weak, PracticeReason.WEAK_TOPIC, size);
  take(fresh, PracticeReason.NEW, size);

  const chosen = new Set(picks.map((pick) => pick.id));
  const rest = (from: PracticeCandidate[]) =>
    from.filter((question) => !chosen.has(question.id));
  take(rest(mistakes), PracticeReason.MISTAKE, size);
  take(rest(reviews), PracticeReason.REVIEW, size);
  take(later, PracticeReason.REVIEW, size);

  return picks;
}

export function nextCardState(
  current: { box: number } | null,
  correct: boolean,
  now: Date,
): { box: number; dueAt: Date } {
  const last = PRACTICE_INTERVAL_DAYS.length - 1;
  const box = correct ? Math.min(current ? current.box + 1 : 1, last) : 0;
  return {
    box,
    dueAt: new Date(now.getTime() + PRACTICE_INTERVAL_DAYS[box] * DAY_MS),
  };
}

export function practiceDay(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

const shiftDay = (day: string, delta: number): string => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
};

export function practiceStreak(
  completedDays: Iterable<string>,
  today: string,
): { current: number; best: number } {
  const days = new Set(completedDays);

  let current = 0;
  for (
    let day = days.has(today) ? today : shiftDay(today, -1);
    days.has(day);
    day = shiftDay(day, -1)
  )
    current += 1;

  let best = 0;
  for (const day of days) {
    if (days.has(shiftDay(day, -1))) continue;
    let run = 0;
    for (let cursor = day; days.has(cursor); cursor = shiftDay(cursor, 1))
      run += 1;
    best = Math.max(best, run);
  }
  return { current, best: Math.max(best, current) };
}

export const lastDays = (today: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) =>
    shiftDay(today, index - count + 1),
  );

export type PracticeReminder =
  | { kind: 'streak'; streak: number }
  | { kind: 'comeback'; idleDays: number };

export function practiceReminder(
  completedDays: Iterable<string>,
  today: string,
  remindDays: number,
): PracticeReminder | null {
  const days = new Set(completedDays);
  if (days.has(today)) return null;

  for (let gap = 1; gap <= remindDays; gap += 1) {
    if (!days.has(shiftDay(today, -gap))) continue;
    return gap === 1
      ? { kind: 'streak', streak: practiceStreak(days, today).current }
      : { kind: 'comeback', idleDays: gap - 1 };
  }
  return null;
}
