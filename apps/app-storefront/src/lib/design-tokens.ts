import type { CSSProperties } from 'react';
import type { DesignTokens } from '@/types/platform';
import { resolveFont } from './fonts';

const GROUP_PREFIX: Record<keyof DesignTokens, string> = {
  colors: 'color',
  fonts: 'font',
  radii: 'radius',
  spacing: 'space',
  shadows: 'shadow',
};

const BASE_COLORS = new Set(['primary', 'onPrimary', 'bg', 'surface', 'ink', 'muted', 'line']);

const toKebab = (value: string): string =>
  value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();

const isSafeValue = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 200 && !/[;{}<>]/.test(value);

export function tokensToCssVars(...layers: (DesignTokens | undefined)[]): CSSProperties {
  const vars: Record<string, string> = {};

  for (const tokens of layers) {
    if (!tokens) continue;

    for (const [group, entries] of Object.entries(tokens)) {
      const prefix = GROUP_PREFIX[group as keyof DesignTokens];
      if (!prefix || !entries) continue;

      for (const [name, value] of Object.entries(entries)) {
        if (group === 'fonts') {
          vars[`--font-${toKebab(name)}`] = resolveFont(value);
          continue;
        }

        if (!isSafeValue(value)) continue;
        vars[`--${prefix}-${toKebab(name)}`] = value;

        if (group === 'colors' && BASE_COLORS.has(name)) vars[`--base-${toKebab(name)}`] = value;
      }
    }
  }

  return vars as CSSProperties;
}
