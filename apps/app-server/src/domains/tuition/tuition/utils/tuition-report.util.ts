export const monthStart = (day: string): string => `${day.slice(0, 7)}-01`;

export function reportMonths(days: string[]): string[] {
  return [...new Set(days.map((day) => day.slice(0, 7)))].sort();
}

export function collectionRate(collectedMinor: number, expectedMinor: number): number | null {
  if (expectedMinor <= 0) return null;
  return Math.min(1, Math.max(0, collectedMinor / expectedMinor));
}

export function changeRatio(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return (current - previous) / previous;
}
