export type ScheduleTermState = 'upcoming' | 'current' | 'ended' | 'undated';

export interface TermDates {
  startsOn: string | null;
  endsOn: string | null;
}

export function termState(term: TermDates, today: string): ScheduleTermState {
  if (!term.startsOn || !term.endsOn) return 'undated';
  if (term.endsOn < today) return 'ended';
  if (term.startsOn > today) return 'upcoming';
  return 'current';
}

export function academicYearOf(startsOn: string | null): string | null {
  if (!startsOn) return null;
  const year = Number(startsOn.slice(0, 4));
  const month = Number(startsOn.slice(5, 7));
  if (!year || !month) return null;
  const first = month >= 8 ? year : year - 1;
  return `${first}/${first + 1}`;
}

export function academicYearRange(year: string): { from: string; to: string } | null {
  const match = /^(\d{4})\/(\d{4})$/.exec(year);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) return null;
  return { from: `${match[1]}-08-01`, to: `${match[2]}-07-31` };
}

export function termsOverlap(a: TermDates, b: TermDates): boolean {
  if (!a.startsOn || !a.endsOn || !b.startsOn || !b.endsOn) return false;
  return a.startsOn <= b.endsOn && b.startsOn <= a.endsOn;
}

export function termsCompete(a: TermDates, b: TermDates, today: string): boolean {
  if (a.startsOn && a.endsOn && b.startsOn && b.endsOn) return termsOverlap(a, b);
  return termState(a, today) !== 'ended' && termState(b, today) !== 'ended';
}

export function pickDefaultTerm<T extends TermDates>(terms: T[], today: string): T | null {
  const by = (state: ScheduleTermState) => terms.filter((row) => termState(row, today) === state);
  const current = by('current')[0];
  if (current) return current;
  const upcoming = by('upcoming').sort((a, b) => a.startsOn!.localeCompare(b.startsOn!))[0];
  if (upcoming) return upcoming;
  const undated = by('undated')[0];
  if (undated) return undated;
  return by('ended').sort((a, b) => b.endsOn!.localeCompare(a.endsOn!))[0] ?? null;
}

export function pickPublicTerm<T extends TermDates>(terms: T[], today: string): T | null {
  const current = terms.find((row) => termState(row, today) === 'current');
  if (current) return current;
  return terms.filter((row) => termState(row, today) === 'upcoming').sort((a, b) => a.startsOn!.localeCompare(b.startsOn!))[0] ?? null;
}
