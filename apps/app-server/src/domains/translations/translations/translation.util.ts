import { createHash } from 'crypto';
import { TRANSLATABLE_SETTING_TYPES } from 'src/shared/constants';
import {
  TranslationFieldState,
  TranslationResourceType,
  TranslationSource,
} from '@academyos/enums';

export const translationKey = (type: TranslationResourceType, id: string): string => `${type}:${id}`;

export const digestOf = (text: string): string => createHash('sha256').update(text.trim()).digest('hex').slice(0, 16);

interface SettingField {
  type?: string;
  translatable?: boolean;
}

export function translatableKeys(schema: Record<string, SettingField> | undefined): string[] {
  return Object.entries(schema ?? {})
    .filter(([, field]) => (TRANSLATABLE_SETTING_TYPES as readonly string[]).includes(field?.type ?? '') && field.translatable !== false)
    .map(([key]) => key);
}

interface SectionLike {
  settings?: Record<string, unknown>;
  blocks?: { id: string; type: string; settings?: Record<string, unknown> }[];
}

interface WidgetLike {
  settingsSchema?: unknown;
  blockSchemas?: unknown;
}

export interface SourceField {
  path: string;
  value: string;
}

export function sectionTextFields(section: SectionLike, widget: WidgetLike | undefined): SourceField[] {
  if (!widget) return [];
  const fields: SourceField[] = [];
  const push = (path: string, value: unknown) => {
    if (typeof value === 'string' && value.trim()) fields.push({ path, value });
  };

  for (const key of translatableKeys(widget.settingsSchema as Record<string, SettingField>)) {
    push(`settings.${key}`, section.settings?.[key]);
  }
  const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, { settingsSchema?: Record<string, SettingField> }>;
  for (const block of section.blocks ?? []) {
    for (const key of translatableKeys(blockSchemas[block.type]?.settingsSchema)) {
      push(`blocks.${block.id}.${key}`, block.settings?.[key]);
    }
  }
  return fields;
}

export function readPath(target: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => (value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined), target);
}

export function writePath(target: unknown, path: string, value: string): void {
  const parts = path.split('.');
  const last = parts.pop()!;
  const parent = parts.length ? readPath(target, parts.join('.')) : target;
  if (parent && typeof parent === 'object') (parent as Record<string, unknown>)[last] = value;
}

interface StoredField {
  digest: string;
  source: TranslationSource;
}

export function fieldState(source: string, stored: StoredField | undefined): TranslationFieldState {
  if (!stored) return TranslationFieldState.MISSING;
  if (stored.digest !== digestOf(source)) return TranslationFieldState.OUTDATED;
  return stored.source === TranslationSource.AI ? TranslationFieldState.DRAFT : TranslationFieldState.DONE;
}
