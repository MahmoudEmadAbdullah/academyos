import { cache } from 'react';
import { gql } from './api';
import { resolveHost } from './host';
import { getI18n } from './i18n/current';
import { STORE_LEGAL_PAGE } from './queries';
import { platformCacheTag } from './page-data';
import type { StoreLegalPage } from './legal-types';

export type { StoreLegalPage } from './legal-types';

export const getLegalPage = cache(async (key: string): Promise<StoreLegalPage | null> => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  try {
    const data = await gql<{ storeLegalPage: { page: StoreLegalPage | null } }>(STORE_LEGAL_PAGE, {
      variables: { host, key, locale },
      revalidate: 300,
      tags: [platformCacheTag(host)],
    });
    return data.storeLegalPage.page;
  } catch {
    return null;
  }
});
