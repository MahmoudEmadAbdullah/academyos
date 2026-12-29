export const THEME_REVIEW_COMMENT_MAX = 600;
export const THEME_RATINGS = [1, 2, 3, 4, 5] as const;

export function normalizeRating(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
}

export function normalizeReviewComment(value: unknown): string {
  return String(value ?? '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, THEME_REVIEW_COMMENT_MAX);
}

export interface RatingSummary {
  average: number;
  count: number;
  distribution: number[];
}

export function summarizeRatings(rows: { _id: number; count: number }[]): RatingSummary {
  const distribution = THEME_RATINGS.map((rating) => rows.find((row) => row._id === rating)?.count ?? 0);
  const count = distribution.reduce((total, value) => total + value, 0);
  const sum = distribution.reduce((total, value, index) => total + value * (index + 1), 0);
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, distribution };
}
