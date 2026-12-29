import { ENTITLEMENTS, EntitlementKey, EntitlementValues, LocalizedLabel } from 'src/shared/constants';
import { UNLIMITED } from '@academyos/constants';
import { EntitlementKind } from '@academyos/enums';

const HIGHLIGHTS: EntitlementKey[] = [
  'courses',
  'students',
  'storage_mb',
  'team_members',
  'custom_domains',
  'atlas_credits',
  'ai_essay_grading',
  'daily_practice',
  'advanced_analytics',
  'leak_tracer',
  'remove_branding',
];

const amount = (value: number, unit?: string): string =>
  unit === 'mb'
    ? `${(value / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`
    : value.toLocaleString('en-US');

export function buildPlanFeatures(values: EntitlementValues, labels: (key: EntitlementKey) => LocalizedLabel): LocalizedLabel[] {
  const lines: LocalizedLabel[] = [];

  for (const key of HIGHLIGHTS) {
    const definition = ENTITLEMENTS[key];
    const value = values?.[key] ?? definition.fallback;
    const label = labels(key);

    if (definition.kind === EntitlementKind.FEATURE) {
      if (value === true) lines.push(label);
      continue;
    }
    if (typeof value !== 'number' || value === 0) continue;

    const unit = 'unit' in definition ? definition.unit : undefined;
    lines.push(
      value === UNLIMITED
        ? { ar: `${label.ar} بلا حدّ`, en: `Unlimited ${label.en.toLowerCase()}` }
        : { ar: `${amount(value, unit)} · ${label.ar}`, en: `${amount(value, unit)} ${label.en.toLowerCase()}` },
    );
  }

  return lines;
}
