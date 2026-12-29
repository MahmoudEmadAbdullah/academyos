import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DatabaseModule } from '../src/infra/database/database.module';
import { BlogModule } from '../src/domains/blog/blog/blog.module';
import { BlogAuthor, BlogAuthorDocument } from '../src/domains/blog/blog/schemas/blog-author.schema';
import { BlogCategory, BlogCategoryDocument } from '../src/domains/blog/blog/schemas/blog-category.schema';
import { BlogPost, BlogPostDocument } from '../src/domains/blog/blog/schemas/blog-post.schema';
import { SITE_BLOG_SEED } from '../src/domains/blog/blog/seeds/site-blog.seed';
import {
  CreateBlogPostService,
  PublishBlogPostService,
  SaveBlogAuthorService,
  SaveBlogCategoryService,
  UpdateBlogPostSettingsService,
} from '../src/domains/blog/blog/services';
import { normalizeSlug } from '../src/domains/blog/blog/utils/blog-post.util';
import { BLOG_SITE_SPACE } from '../src/shared/constants';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, BlogModule],
})
class SeedSiteBlogModule {}

const SPACE = BLOG_SITE_SPACE;
const HOUR = 60 * 60 * 1000;

async function main() {
  const apply = process.argv.includes('--apply');
  const app = await NestFactory.createApplicationContext(SeedSiteBlogModule, { logger: ['error'] });
  const posts = app.get<Model<BlogPostDocument>>(getModelToken(BlogPost.name));
  const categories = app.get<Model<BlogCategoryDocument>>(getModelToken(BlogCategory.name));
  const authors = app.get<Model<BlogAuthorDocument>>(getModelToken(BlogAuthor.name));

  const exists = async (slug: string) => {
    const normalized = normalizeSlug(slug) ?? slug;
    return Boolean(await posts.exists({ space: SPACE, $or: [{ slug: normalized }, { previousSlugs: normalized }] }));
  };

  if (apply) await Promise.all([posts.syncIndexes(), categories.syncIndexes(), authors.syncIndexes()]);

  const created: Record<'ar' | 'en', (string | null)[]> = { ar: [], en: [] };
  let total = 0;

  for (const locale of ['ar', 'en'] as const) {
    const seed = SITE_BLOG_SEED[locale];
    console.log(`\n── ${locale} ──`);

    let author: { _id: unknown } | null = await authors.findOne({ space: SPACE, slug: seed.author.slug }).select('_id').lean();
    if (!author) {
      console.log(`كاتب جديد: ${seed.author.name}`);
      if (apply) author = await app.get(SaveBlogAuthorService).execute(SPACE, null, seed.author);
    }

    const categoryIds = new Map<string, string>();
    for (const [order, category] of seed.categories.entries()) {
      const slug = normalizeSlug(category.slug) ?? category.slug;
      let row: { _id: unknown } | null = await categories.findOne({ space: SPACE, locale, slug }).select('_id').lean();
      if (!row) {
        console.log(`قسم جديد: ${category.name}`);
        if (apply) row = await app.get(SaveBlogCategoryService).execute(SPACE, { ...category, slug, locale, order });
      }
      if (row) categoryIds.set(category.slug, String(row._id));
    }

    const now = Date.now();
    for (const [index, article] of seed.articles.entries()) {
      if (await exists(article.slug)) {
        console.log(`موجودة — اتسابت: ${article.title}`);
        created[locale].push(null);
        continue;
      }
      total += 1;
      console.log(`مقالة جديدة: ${article.title}`);
      if (!apply) {
        created[locale].push(null);
        continue;
      }

      const post = await app.get(CreateBlogPostService).execute(SPACE, null, {
        title: article.title,
        excerpt: article.excerpt,
        body: article.body,
        tags: article.tags,
        slug: article.slug,
        locale,
        category: categoryIds.get(article.category) ?? null,
        author: author ? String(author._id) : null,
        seo: { ...article.seo, noindex: false },
      });
      const published = await app.get(PublishBlogPostService).execute(SPACE, String(post._id), null, post.revision);
      const at = new Date(now - (index + 1) * HOUR);
      await posts.updateOne({ _id: published.post._id }, { $set: { publishedAt: at, firstPublishedAt: at, contentUpdatedAt: at, announcedAt: at } });
      if (index === 0) await app.get(UpdateBlogPostSettingsService).setFeatured(SPACE, String(post._id), true);
      created[locale].push(String(post._id));
    }
  }

  if (apply) {
    const settings = app.get(UpdateBlogPostSettingsService);
    for (const [index, ar] of created.ar.entries()) {
      const en = created.en[index];
      if (ar && en) await settings.linkTranslation(SPACE, ar, en);
    }
  }

  console.log(apply ? `\nاتكتب ${total} مقالة` : `\nمعاينة: ${total} مقالة هتتضاف — شغّل بـ --apply للكتابة`);
  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
