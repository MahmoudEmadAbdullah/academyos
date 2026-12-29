import { normalizeBlogBody } from '../utils/blog-body.util';
import { normalizeSlug, normalizeTags } from '../utils/blog-post.util';
import { SITE_BLOG_SEED } from './site-blog.seed';
import { BLOG_LIMITS } from '@academyos/constants';

describe('مقالات مدوّنة أكاديمي أو إس', () => {
  for (const locale of ['ar', 'en'] as const) {
    const seed = SITE_BLOG_SEED[locale];

    it(`${locale}: نفس عدد المقالات في اللغتين (الربط بالترتيب)`, () => {
      expect(seed.articles).toHaveLength(SITE_BLOG_SEED.ar.articles.length);
    });

    it.each(seed.articles.map((article) => [article.slug, article]))(`${locale} · %s`, (_slug, article) => {
      expect(normalizeSlug(article.slug)).toBe(article.slug);
      expect(article.title.length).toBeLessThanOrEqual(BLOG_LIMITS.title);
      expect(article.excerpt.length).toBeLessThanOrEqual(BLOG_LIMITS.excerpt);
      expect(article.seo.title.length).toBeLessThanOrEqual(BLOG_LIMITS.seoTitle);
      expect(article.seo.description.length).toBeLessThanOrEqual(BLOG_LIMITS.seoDescription);
      expect(normalizeTags(article.tags)).toHaveLength(article.tags.length);
      expect(seed.categories.some((category) => category.slug === article.category)).toBe(true);

      const body = normalizeBlogBody(article.body, { site: true });
      expect(body.map((block) => block.type)).toEqual(article.body.map((block) => block.type));
      const links = (text: string) => (text.match(/\]\(/g) ?? []).length;
      const raw = JSON.stringify(article.body);
      expect(links(JSON.stringify(body))).toBe(links(raw));
      expect(body.some((block) => block.type === 'cta' && block.href === '/start')).toBe(true);
    });

    it(`${locale}: الأقسام روابطها سليمة`, () => {
      for (const category of seed.categories) expect(normalizeSlug(category.slug)).toBe(category.slug);
    });
  }
});
