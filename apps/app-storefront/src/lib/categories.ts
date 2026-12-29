import 'server-only';
import { cache } from 'react';
import { gql } from './api';
import type { StoreCategory, StoreCategoryTree } from './category-types';
import { resolveHost } from './host';
import { getI18n } from './i18n/current';
import { platformCacheTag } from './page-data';
import { STORE_CATEGORIES, STORE_CATEGORY } from './queries';

const contentLocale = async () => (await getI18n()).content;

export const getStoreCategories = cache(async (): Promise<StoreCategoryTree | null> => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  try {
    const data = await gql<{ storeCategories: StoreCategoryTree }>(STORE_CATEGORIES, {
      variables: { host, locale },
      tags: [platformCacheTag(host)],
    });
    return data.storeCategories;
  } catch {
    return null;
  }
});

export const getStoreCategory = cache(async (slug: string): Promise<{ category: StoreCategory | null; redirect: string | null }> => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  const data = await gql<{ storeCategory: { category: StoreCategory | null; redirect: string | null } }>(STORE_CATEGORY, {
    variables: { host, slug, locale },
    tags: [platformCacheTag(host)],
  });
  return data.storeCategory;
});
