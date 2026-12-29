export interface RatingSummary {
  count: number;
  average: number | null;
  breakdown: number[];
}

export function summarizeRatings(rows: { rating: number; count: number }[]): RatingSummary {
  const breakdown = [0, 0, 0, 0, 0];
  for (const row of rows) {
    const rating = Math.round(row.rating);
    if (rating >= 1 && rating <= 5 && row.count > 0) breakdown[rating - 1] += row.count;
  }
  const count = breakdown.reduce((sum, value) => sum + value, 0);
  const total = breakdown.reduce((sum, value, index) => sum + value * (index + 1), 0);
  return { count, average: count ? Math.round((total / count) * 10) / 10 : null, breakdown };
}

export function publicReviewerName(name: string | null | undefined): string | null {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return null;
  return parts.length > 1 ? `${parts[0]} ${Array.from(parts[1])[0]}.` : parts[0];
}
