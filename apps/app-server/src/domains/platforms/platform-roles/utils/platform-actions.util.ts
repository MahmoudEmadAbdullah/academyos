import { LEGACY_ACTION_SPLITS } from 'src/shared/constants';
import { IMPLIED_PLATFORM_READS } from '@academyos/constants';
import { PlatformAction } from '@academyos/enums';

export function expandLegacyActions(actions: readonly string[], version: number | null | undefined): PlatformAction[] {
  const from = version ?? 1;
  const result = new Set(actions as PlatformAction[]);
  for (const split of LEGACY_ACTION_SPLITS) {
    if (split.version > from && result.has(split.from)) split.to.forEach((action) => result.add(action));
  }
  return [...result];
}

export function withImpliedPlatformReads(actions: readonly PlatformAction[]): PlatformAction[] {
  const result = new Set(actions);
  for (const action of actions) {
    const read = IMPLIED_PLATFORM_READS[action];
    if (read) result.add(read);
  }
  return [...result];
}
