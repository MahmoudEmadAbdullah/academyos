export const STANDING_WEIGHTS = { attendance: 30, lessons: 25, homework: 25, grades: 20 } as const;
export type StandingPart = keyof typeof STANDING_WEIGHTS;

export const STANDING_MIN_WEIGHT = 50;

export interface StandingInput {
  attendance: { present: number; late: number; absent: number; excused: number };
  lessons: { completed: number; total: number };
  homework: { submitted: number; due: number };
  grades: number[];
}

export interface Standing {
  score: number | null;
  insufficient: boolean;
  parts: { key: StandingPart; weight: number; value: number | null }[];
}

const ratio = (num: number, den: number): number | null => (den > 0 ? Math.min(1, Math.max(0, num / den)) : null);

export function studentStanding(input: StandingInput): Standing {
  const { present, late, absent } = input.attendance;
  const values: Record<StandingPart, number | null> = {
    attendance: ratio(present + late * 0.5, present + late + absent),
    lessons: ratio(input.lessons.completed, input.lessons.total),
    homework: ratio(input.homework.submitted, input.homework.due),
    grades: input.grades.length ? input.grades.reduce((sum, value) => sum + Math.min(1, Math.max(0, value)), 0) / input.grades.length : null,
  };
  const parts = (Object.keys(STANDING_WEIGHTS) as StandingPart[]).map((key) => ({ key, weight: STANDING_WEIGHTS[key], value: values[key] }));
  const available = parts.filter((part) => part.value !== null);
  const weight = available.reduce((sum, part) => sum + part.weight, 0);
  if (weight < STANDING_MIN_WEIGHT) return { score: null, insufficient: true, parts };
  const score = available.reduce((sum, part) => sum + part.weight * (part.value as number), 0) / weight;
  return { score: Math.round(score * 100), insufficient: false, parts };
}
