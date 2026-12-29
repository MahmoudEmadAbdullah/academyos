import { getI18n } from '@/lib/i18n/current';
import { getLegalPage } from '@/lib/legal';
import { legalBlocks } from '@/lib/legal-types';
import type { LegalKey } from '@/lib/routes';

export async function loadLegalView(key: LegalKey) {
  const [{ m, f }, page] = await Promise.all([getI18n(), getLegalPage(key)]);
  if (!page) return { m, f, page: null };

  return {
    m,
    f,
    page: {
      key: page.key,
      title: page.title,
      headline: page.headline,
      lead: page.lead || null,
      updated: m.legal.updated(f.date(page.updatedAt)),
      sections: page.sections.map((section, index) => ({
        id: section.id,
        anchor: `s-${index + 1}`,
        number: f.number(index + 1),
        title: section.title,
        blocks: legalBlocks(section.body),
      })),
    },
  };
}

type LegalModel = Awaited<ReturnType<typeof loadLegalView>>;
export type LegalViewPage = NonNullable<LegalModel['page']>;
export type LegalViewProps = Omit<LegalModel, 'page'> & { page: LegalViewPage };
