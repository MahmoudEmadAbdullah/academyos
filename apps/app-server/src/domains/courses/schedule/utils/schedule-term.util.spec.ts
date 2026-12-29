import { academicYearOf, academicYearRange, pickDefaultTerm, pickPublicTerm, termState, termsCompete, termsOverlap } from './schedule-term.util';

const T = (startsOn: string | null, endsOn: string | null, id = '') => ({ id, startsOn, endsOn });
const today = '2026-11-25';

describe('termState', () => {
  it('من التاريخ والأيام شاملة', () => {
    expect(termState(T('2026-09-01', '2027-01-31'), today)).toBe('current');
    expect(termState(T('2026-11-25', '2026-11-25'), today)).toBe('current');
    expect(termState(T('2027-02-01', '2027-06-30'), today)).toBe('upcoming');
    expect(termState(T('2026-02-01', '2026-11-24'), today)).toBe('ended');
    expect(termState(T(null, null), today)).toBe('undated');
    expect(termState(T('2026-09-01', null), today)).toBe('undated');
  });
});

describe('academicYearOf', () => {
  it('أغسطس لحد يوليو', () => {
    expect(academicYearOf('2026-09-20')).toBe('2026/2027');
    expect(academicYearOf('2027-02-01')).toBe('2026/2027');
    expect(academicYearOf('2027-07-10')).toBe('2026/2027');
    expect(academicYearOf('2026-08-01')).toBe('2026/2027');
    expect(academicYearOf('2026-07-31')).toBe('2025/2026');
    expect(academicYearOf(null)).toBeNull();
  });
  it('الحدود بنفس التعريف', () => {
    expect(academicYearRange('2026/2027')).toEqual({ from: '2026-08-01', to: '2027-07-31' });
    expect(academicYearRange('2026/2028')).toBeNull();
    expect(academicYearRange('x')).toBeNull();
  });
});

describe('termsOverlap · termsCompete', () => {
  it('التقاطع شامل الحدّين', () => {
    expect(termsOverlap(T('2026-09-01', '2027-01-31'), T('2027-01-31', '2027-06-30'))).toBe(true);
    expect(termsOverlap(T('2026-09-01', '2027-01-31'), T('2027-02-01', '2027-06-30'))).toBe(false);
    expect(termsOverlap(T(null, null), T('2027-02-01', '2027-06-30'))).toBe(false);
  });
  it('من غير تاريخ = بتتنافس مع اللي مش منتهي بس', () => {
    expect(termsCompete(T(null, null), T('2026-09-01', '2027-01-31'), today)).toBe(true);
    expect(termsCompete(T(null, null), T('2025-09-01', '2026-01-31'), today)).toBe(false);
    expect(termsCompete(T('2025-09-01', '2026-01-31'), T('2026-09-01', '2027-01-31'), today)).toBe(false);
  });
});

describe('pickDefaultTerm · pickPublicTerm', () => {
  const ended = T('2026-02-01', '2026-06-30', 'ended');
  const older = T('2025-09-01', '2026-01-31', 'older');
  const current = T('2026-09-01', '2027-01-31', 'current');
  const next = T('2027-02-01', '2027-06-30', 'next');
  const later = T('2027-07-01', '2027-08-30', 'later');
  const draft = T(null, null, 'draft');

  it('الجاري ← أقرب قادم ← من غير تاريخ ← آخر منتهي', () => {
    expect(pickDefaultTerm([ended, next, current, draft], today)?.id).toBe('current');
    expect(pickDefaultTerm([later, ended, next, draft], today)?.id).toBe('next');
    expect(pickDefaultTerm([older, draft, ended], today)?.id).toBe('draft');
    expect(pickDefaultTerm([older, ended], today)?.id).toBe('ended');
    expect(pickDefaultTerm([], today)).toBeNull();
  });
  it('الموقع: الجاري أو أقرب قادم بس', () => {
    expect(pickPublicTerm([ended, current, next], today)?.id).toBe('current');
    expect(pickPublicTerm([later, next, ended], today)?.id).toBe('next');
    expect(pickPublicTerm([ended, draft], today)).toBeNull();
  });
});
