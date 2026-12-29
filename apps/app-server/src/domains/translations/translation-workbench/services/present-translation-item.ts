import { THEME_TEXT_EN } from 'src/domains/themes/themes/seeds/theme-text.en';
import { TranslationIndex } from '../../translations/services';
import { fieldState } from '../../translations/translation.util';
import { SourceFieldRow, SourceItem } from './build-translation-sources.service';
import { TranslationFieldState, TranslationResourceType } from '@academyos/enums';

export interface PresentedField extends SourceFieldRow {
  translation: string | null;
  state: TranslationFieldState;
}

export interface PresentedEntry {
  key: string;
  type: TranslationResourceType;
  label: string;
  fields: PresentedField[];
}

export interface TranslationCounts {
  total: number;
  done: number;
  draft: number;
  outdated: number;
  missing: number;
}

export function presentEntries(item: SourceItem, index: TranslationIndex, locale: string): PresentedEntry[] {
  const dictionary: Readonly<Record<string, string>> = locale === 'en' ? THEME_TEXT_EN : {};
  return item.entries.map((entry) => ({
    key: entry.key,
    type: entry.type,
    label: entry.label,
    fields: entry.fields.map((field) => {
      const stored = index.get(entry.key)?.get(field.path);
      const themed = stored ? undefined : dictionary[field.value.trim()];
      return {
        ...field,
        translation: stored?.value ?? themed ?? null,
        state: themed ? TranslationFieldState.THEME : fieldState(field.value, stored),
      };
    }),
  }));
}

export function countFields(entries: PresentedEntry[]): TranslationCounts {
  const counts: TranslationCounts = { total: 0, done: 0, draft: 0, outdated: 0, missing: 0 };
  for (const field of entries.flatMap((entry) => entry.fields)) {
    counts.total++;
    if (field.state === TranslationFieldState.DONE || field.state === TranslationFieldState.THEME) counts.done++;
    else if (field.state === TranslationFieldState.DRAFT) counts.draft++;
    else if (field.state === TranslationFieldState.OUTDATED) counts.outdated++;
    else counts.missing++;
  }
  return counts;
}
