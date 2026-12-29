import { DEFAULT_MENUS } from 'src/shared/constants';
import { translatableKeys } from 'src/domains/translations/translations/translation.util';
import { ACADEMY_CATALOG } from './academy-catalog.seed';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';
import { RIWAQ_CATALOG } from './riwaq-catalog.seed';
import { SADEEM_CATALOG } from './sadeem-catalog.seed';
import { ATHAR_CATALOG } from './athar-catalog.seed';
import { NAQSH_CATALOG } from './naqsh-catalog.seed';
import { HESSA_CATALOG } from './hessa-catalog.seed';
import { MATN_CATALOG } from './matn-catalog.seed';
import { THEME_TEXT_EN } from './theme-text.en';

type Loose = Record<string, any>;

function catalogTexts(catalog: Loose): string[] {
  const texts: string[] = [];
  const widgets = new Map<string, Loose>((catalog.widgetCatalog ?? []).map((widget: Loose) => [widget.key, widget]));
  for (const page of catalog.pages ?? []) {
    texts.push(page.title);
    for (const section of page.sections ?? []) {
      const widget = widgets.get(section.widget);
      for (const key of translatableKeys(widget?.settingsSchema)) texts.push(section.settings?.[key]);
      for (const block of section.blocks ?? []) {
        for (const key of translatableKeys(widget?.blockSchemas?.[block.type]?.settingsSchema)) texts.push(block.settings?.[key]);
      }
    }
  }
  return texts.filter((text): text is string => typeof text === 'string' && /[؀-ۿ]/.test(text));
}

describe('THEME_TEXT_EN', () => {
  it.each([
    ['academy', ACADEMY_CATALOG],
    ['adwaa', ADWAA_CATALOG],
    ['riwaq', RIWAQ_CATALOG],
    ['sadeem', SADEEM_CATALOG],
    ['athar', ATHAR_CATALOG],
    ['naqsh', NAQSH_CATALOG],
    ['hessa', HESSA_CATALOG],
    ['matn', MATN_CATALOG],
  ])('كل نصّ افتراضي في كتالوج %s ليه ترجمة', (_name, catalog) => {
    const missing = catalogTexts(catalog as Loose).filter((text) => !THEME_TEXT_EN[text.trim()]);
    expect(missing).toEqual([]);
  });

  it('عناوين القوايم الافتراضية ليها ترجمة', () => {
    const titles: string[] = [];
    const walk = (items: { title: string; children?: unknown[] }[]) =>
      items.forEach((item) => {
        titles.push(item.title);
        walk((item.children ?? []) as never);
      });
    DEFAULT_MENUS.forEach((menu) => walk(menu.items as never));
    expect(titles.filter((title) => !THEME_TEXT_EN[title])).toEqual([]);
  });
});
