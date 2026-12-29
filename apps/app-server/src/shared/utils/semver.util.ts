export const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export type SemverParts = { major: number; minor: number; patch: number };

export function parseSemver(value: string | null | undefined): SemverParts | null {
  const match = SEMVER_PATTERN.exec((value ?? '').trim());
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

export const formatSemver = ({ major, minor, patch }: SemverParts): string =>
  `${major}.${minor}.${patch}`;

export function nextSemver(
  current: string | null | undefined,
  bump: 'major' | 'minor' | 'patch' = 'patch',
): string {
  const parts = parseSemver(current) ?? { major: 1, minor: 0, patch: -1 };

  if (bump === 'major') return formatSemver({ major: parts.major + 1, minor: 0, patch: 0 });
  if (bump === 'minor') return formatSemver({ major: parts.major, minor: parts.minor + 1, patch: 0 });
  return formatSemver({ ...parts, patch: parts.patch + 1 });
}

export function compareSemver(a: string, b: string): number {
  const left = parseSemver(a);
  const right = parseSemver(b);
  if (!left || !right) return 0;

  return (
    left.major - right.major || left.minor - right.minor || left.patch - right.patch
  );
}

export const semverFromSequence = (sequence: number): string =>
  formatSemver({ major: 1, minor: 0, patch: Math.max(sequence - 1, 0) });
