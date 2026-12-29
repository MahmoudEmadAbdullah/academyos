import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindStoreBlogService, RecordBlogPostViewService } from 'src/domains/blog/blog/services';
import type { StoreBlogList } from 'src/domains/blog/blog/services/find-store-blog.service';
import type { StorePost, StorePostSummary } from 'src/domains/blog/blog/utils/blog-present.util';
import { blogTranslationPaths, blogTranslationView, foldBlogTranslation } from 'src/domains/blog/blog/utils/blog-translation.util';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolveWidgetDataService } from 'src/domains/themes/render/services';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { BlogPresenterService } from 'src/gateways/shared/blog/blog-presenter.service';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  StoreBlogCategoryModel,
  StoreBlogFeedResponse,
  StoreBlogListResponse,
  StoreBlogPostResponse,
} from 'src/gateways/shared/models/blog.models';
import { BLOG_SITE_SPACE, blogSpaceOfPlatform, isSupportedLocale } from 'src/shared/constants';
import { TranslationResourceType } from '@academyos/enums';

type Category = { id: string; name: string; slug: string; description: string; postsCount?: number | null; cover?: string | null; seo?: { title: string | null; description: string | null } };

@Resolver()
export class StoreBlogResolver {
  constructor(
    private readonly findStoreBlogService: FindStoreBlogService,
    private readonly recordBlogPostViewService: RecordBlogPostViewService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly resolveWidgetDataService: ResolveWidgetDataService,
    private readonly applyTranslationsService: ApplyTranslationsService,
    private readonly presenter: BlogPresenterService,
  ) {}

  @Query(() => StoreBlogListResponse, { name: 'storeBlogPosts', description: 'عام — مقالات المنصّة المنشورة (اختياري بقسم أو وسم أو كاتب أو بحث)' })
  async storeBlogPosts(
    @Args('host') host: string,
    @Args('category', { type: () => String, nullable: true }) category: string | null,
    @Args('tag', { type: () => String, nullable: true }) tag: string | null,
    @Args('author', { type: () => String, nullable: true }) author: string | null,
    @Args('search', { type: () => String, nullable: true }) search: string | null,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية' }) locale: string | null,
  ): Promise<StoreBlogListResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const space = blogSpaceOfPlatform(String(platform._id));
    const [list, categories] = await Promise.all([
      this.findStoreBlogService.list(space, { category, tag, author, search, page, limit }),
      this.findStoreBlogService.categories(space),
    ]);
    await this.translateList(platform, locale, list.posts, [...categories, ...(list.category ? [list.category] : [])]);
    return this.listResponse(list, categories);
  }

  @Query(() => StoreBlogPostResponse, { name: 'storeBlogPost', description: 'عام — مقالة منشورة بالرابط، أو تحويل لو الرابط قديم' })
  async storeBlogPost(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية' }) locale: string | null,
  ): Promise<StoreBlogPostResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const result = await this.findStoreBlogService.post(blogSpaceOfPlatform(String(platform._id)), slug);
    if (!result) return { success: true, message: 'المقالة غير موجودة', post: null, related: [], redirect: null, translation: null };
    if ('redirect' in result) return { success: true, message: 'تم نقل المقالة', post: null, related: [], redirect: result.redirect, translation: null };

    const post = await this.translatePost(platform, locale, result.post);
    await this.translateList(platform, locale, result.related, post.category ? [post.category as Category] : []);
    const courses = post.body.filter((block) => block.type === 'course' && block.course).map((block) => block.course!);
    const [images, cards] = await Promise.all([
      this.presenter.images(post, result.related.map((item) => [item.cover, item.author?.avatar])),
      this.resolveWidgetDataService.courseCards(platform, courses),
    ]);
    const cardImages = await this.presenter.images([...cards.values()].map((card) => card.cover));
    const resolvedCards = new Map([...cards].map(([id, card]) => [id, { ...card, cover: card.cover?.startsWith('media://') ? (cardImages.get(card.cover) ?? null) : card.cover }]));

    return {
      success: true,
      message: 'تم جلب المقالة',
      post: this.presenter.storePost(images, post, resolvedCards),
      related: result.related.map((item) => this.presenter.storeSummary(images, item)),
      redirect: null,
      translation: null,
    };
  }

  @Query(() => StoreBlogFeedResponse, { name: 'storeBlogFeed', description: 'عام — المنشور كله للـsitemap وRSS (من غير noindex)' })
  async storeBlogFeed(
    @Args('host') host: string,
    @Args('locale', { type: () => String, nullable: true }) locale: string | null,
  ): Promise<StoreBlogFeedResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const posts = await this.findStoreBlogService.feed(blogSpaceOfPlatform(String(platform._id)));
    await this.translateList(platform, locale, posts, []);
    const images = await this.presenter.images(posts.map((post) => post.cover));
    return { success: true, message: 'تم جلب المقالات', posts: posts.map((post) => this.presenter.storeSummary(images, post)) };
  }

  @Mutation(() => BaseResponse, { name: 'recordBlogPostView', description: 'عام — مشاهدة مقالة (مرّة لكل زائر في اليوم)' })
  async recordBlogPostView(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('visitor') visitor: string,
  ): Promise<BaseResponse> {
    try {
      const platform = await this.resolvePlatformByHostService.execute(host);
      await this.recordBlogPostViewService.execute(blogSpaceOfPlatform(String(platform._id)), slug, visitor);
    } catch {
    }
    return { success: true, message: 'تم' };
  }

  @Query(() => StoreBlogListResponse, { name: 'siteBlogPosts', description: 'عام — مقالات مدوّنة أكاديمي أو إس بلغة' })
  async siteBlogPosts(
    @Args('locale') locale: string,
    @Args('category', { type: () => String, nullable: true }) category: string | null,
    @Args('tag', { type: () => String, nullable: true }) tag: string | null,
    @Args('author', { type: () => String, nullable: true }) author: string | null,
    @Args('search', { type: () => String, nullable: true }) search: string | null,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
  ): Promise<StoreBlogListResponse> {
    const lang = isSupportedLocale(locale) ? locale : 'ar';
    const [list, categories] = await Promise.all([
      this.findStoreBlogService.list(BLOG_SITE_SPACE, { category, tag, author, search, page, limit, locale: lang }),
      this.findStoreBlogService.categories(BLOG_SITE_SPACE, lang),
    ]);
    return this.listResponse(list, categories);
  }

  @Query(() => StoreBlogPostResponse, { name: 'siteBlogPost', description: 'عام — مقالة من مدوّنة أكاديمي أو إس بالرابط واللغة' })
  async siteBlogPost(@Args('locale') locale: string, @Args('slug') slug: string): Promise<StoreBlogPostResponse> {
    const lang = isSupportedLocale(locale) ? locale : 'ar';
    const result = await this.findStoreBlogService.post(BLOG_SITE_SPACE, slug, lang);
    if (!result) return { success: true, message: 'المقالة غير موجودة', post: null, related: [], redirect: null, translation: null };
    if ('redirect' in result) return { success: true, message: 'تم نقل المقالة', post: null, related: [], redirect: result.redirect, translation: null };
    const images = await this.presenter.images(result.post, result.related.map((item) => [item.cover, item.author?.avatar]));
    return {
      success: true,
      message: 'تم جلب المقالة',
      post: this.presenter.storePost(images, result.post),
      related: result.related.map((item) => this.presenter.storeSummary(images, item)),
      redirect: null,
      translation: result.translation,
    };
  }

  @Query(() => StoreBlogFeedResponse, { name: 'siteBlogFeed', description: 'عام — مقالات أكاديمي أو إس للـsitemap وRSS' })
  async siteBlogFeed(@Args('locale') locale: string): Promise<StoreBlogFeedResponse> {
    const posts = await this.findStoreBlogService.feed(BLOG_SITE_SPACE, isSupportedLocale(locale) ? locale : 'ar');
    const images = await this.presenter.images(posts.map((post) => post.cover));
    return { success: true, message: 'تم جلب المقالات', posts: posts.map((post) => this.presenter.storeSummary(images, post)) };
  }

  private async listResponse(list: StoreBlogList, categories: Category[]): Promise<StoreBlogListResponse> {
    const images = await this.presenter.images(
      list.posts.map((post) => [post.cover, post.author?.avatar]),
      list.category?.cover,
      list.author?.avatar,
    );
    const category = (row: Category | null): StoreBlogCategoryModel | null =>
      row
        ? {
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description ?? '',
            cover: this.presenter.url(images, row.cover ?? null),
            seoTitle: row.seo?.title ?? null,
            seoDescription: row.seo?.description ?? null,
            postsCount: row.postsCount ?? null,
          }
        : null;
    return {
      success: true,
      message: list.posts.length ? 'تم جلب المقالات' : 'لا توجد مقالات',
      posts: list.posts.map((post) => this.presenter.storeSummary(images, post)),
      total: list.total,
      page: list.page,
      pages: list.pages,
      category: category(list.category),
      tag: list.tag,
      author: list.author ? { ...list.author, avatar: this.presenter.url(images, list.author.avatar) } : null,
      categories: categories.map((row) => category(row)!),
      notFound: list.notFound,
    };
  }

  private async translateList(platform: PlatformDocument, locale: string | null, posts: StorePostSummary[], categories: Category[]): Promise<void> {
    if (!locale) return;
    const seen = new Map<string, Category[]>();
    for (const row of [...categories, ...posts.map((post) => post.category).filter((item): item is NonNullable<typeof item> => Boolean(item))]) {
      seen.set(row.id, [...(seen.get(row.id) ?? []), row as Category]);
    }
    await this.applyTranslationsService.execute(String(platform._id), locale, [
      ...posts.map((post) => ({
        key: translationKey(TranslationResourceType.BLOG_POST, post.id),
        target: post,
        paths: ['title', 'excerpt'],
      })),
      ...[...seen.entries()].flatMap(([id, rows]) =>
        rows.map((row) => ({ key: translationKey(TranslationResourceType.BLOG_CATEGORY, id), target: row, paths: ['name', 'description'] })),
      ),
    ]);
  }

  private async translatePost(platform: PlatformDocument, locale: string | null, post: StorePost): Promise<StorePost> {
    if (!locale) return post;
    const view = blogTranslationView(post);
    const category = post.category ? { ...post.category } : null;
    await this.applyTranslationsService.execute(String(platform._id), locale, [
      { key: translationKey(TranslationResourceType.BLOG_POST, post.id), target: view, paths: blogTranslationPaths(view) },
      ...(category ? [{ key: translationKey(TranslationResourceType.BLOG_CATEGORY, category.id), target: category, paths: ['name'] }] : []),
    ]);
    return { ...foldBlogTranslation(post, view), category };
  }
}
