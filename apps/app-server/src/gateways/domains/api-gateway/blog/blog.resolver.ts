import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CreateBlogPostService,
  DeleteBlogPostsService,
  FindBlogPostsService,
  FindBlogTaxonomyService,
  GetBlogAnalyticsService,
  PublishBlogPostService,
  SaveBlogAuthorService,
  SaveBlogCategoryService,
  SaveBlogPostService,
  UpdateBlogPostSettingsService,
} from 'src/domains/blog/blog/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { EnsureBlogMenuLinkService } from 'src/domains/navigation/menus/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { BlogPresenterService } from 'src/gateways/shared/blog/blog-presenter.service';
import { CurrentPlatform, CurrentUser, RequireFeature, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  BlogAnalyticsResponse,
  BlogAuthorResponse,
  BlogCategoryResponse,
  BlogCountResponse,
  BlogPostContentInput,
  BlogPostResponse,
  BlogPostsFilterInput,
  BlogPostsResponse,
  BlogTaxonomyResponse,
  CreateBlogPostInput,
  SaveBlogAuthorInput,
  SaveBlogCategoryInput,
} from 'src/gateways/shared/models/blog.models';
import { blogSpaceOfPlatform } from 'src/shared/constants';
import { BLOG_LIMITS } from '@academyos/constants';
import { AnalyticsPeriod, PlatformAction } from '@academyos/enums';

const spaceOf = (platform: PlatformDocument) => blogSpaceOfPlatform(String(platform._id));
const userOf = (user: { _id: unknown } | null | undefined) => (user ? String(user._id) : null);

@Resolver()
@UseGuards(GqlAuthGuard, PlatformAccessGuard)
export class BlogResolver {
  constructor(
    private readonly findBlogPostsService: FindBlogPostsService,
    private readonly findBlogTaxonomyService: FindBlogTaxonomyService,
    private readonly getBlogAnalyticsService: GetBlogAnalyticsService,
    private readonly createBlogPostService: CreateBlogPostService,
    private readonly saveBlogPostService: SaveBlogPostService,
    private readonly publishBlogPostService: PublishBlogPostService,
    private readonly updateBlogPostSettingsService: UpdateBlogPostSettingsService,
    private readonly deleteBlogPostsService: DeleteBlogPostsService,
    private readonly saveBlogCategoryService: SaveBlogCategoryService,
    private readonly saveBlogAuthorService: SaveBlogAuthorService,
    private readonly presenter: BlogPresenterService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
    private readonly ensureBlogMenuLinkService: EnsureBlogMenuLinkService,
  ) {}

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_READ)
  @Query(() => BlogPostsResponse, { name: 'blogPosts', description: 'مقالات المدوّنة بكل حالاتها وعدّاد لكل تبويب' })
  async blogPosts(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('input', { type: () => BlogPostsFilterInput, nullable: true }) input: BlogPostsFilterInput | null,
  ): Promise<BlogPostsResponse> {
    const result = await this.findBlogPostsService.execute(spaceOf(platform), input ?? {});
    const images = await this.presenter.images(result.rows.map((row) => [row.cover, (row.draft as { cover?: string } | null)?.cover]));
    return {
      success: true,
      message: 'تم جلب المقالات',
      posts: result.rows.map((row) => this.presenter.row(images, row)),
      total: result.total,
      page: result.page,
      pages: result.pages,
      counts: result.counts,
    };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_READ)
  @Query(() => BlogPostResponse, { name: 'blogPost', description: 'مقالة كاملة للمحرّر — بمسوّدتها' })
  async blogPost(@CurrentPlatform() platform: PlatformDocument, @Args('id', { type: () => ID }) id: string): Promise<BlogPostResponse> {
    return this.respond(platform, id, 'تم جلب المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_READ)
  @Query(() => BlogTaxonomyResponse, { name: 'blogTaxonomy', description: 'الأقسام والكتّاب والوسوم المستعملة' })
  async blogTaxonomy(@CurrentPlatform() platform: PlatformDocument): Promise<BlogTaxonomyResponse> {
    const space = spaceOf(platform);
    const [categories, authors, tags] = await Promise.all([
      this.findBlogTaxonomyService.categories(space),
      this.findBlogTaxonomyService.authors(space),
      this.findBlogTaxonomyService.tags(space),
    ]);
    const images = await this.presenter.images(categories.map((row) => row.cover), authors.map((row) => row.avatar));
    return {
      success: true,
      message: 'تم جلب الأقسام والكتّاب',
      categories: categories.map((row) => this.presenter.category(images, row)),
      authors: authors.map((row) => this.presenter.author(images, row)),
      tags,
    };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @Query(() => BlogAnalyticsResponse, { name: 'blogAnalytics', description: 'مشاهدات المقالات والطلبات المدفوعة اللي جت منها في الفترة' })
  async blogAnalytics(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('period', { type: () => AnalyticsPeriod, defaultValue: AnalyticsPeriod.LAST_30_DAYS }) period: AnalyticsPeriod,
  ): Promise<BlogAnalyticsResponse> {
    const data = await this.getBlogAnalyticsService.execute(spaceOf(platform), period);
    return { success: true, message: 'تم جلب تحليلات المدوّنة', data: { period, ...data } };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'createBlogPost', description: 'مقالة جديدة — بتبدأ مسوّدة' })
  async createBlogPost(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
    @Args('input') input: CreateBlogPostInput,
  ): Promise<BlogPostResponse> {
    const post = await this.createBlogPostService.execute(spaceOf(platform), userOf(user), input);
    return this.respond(platform, String(post._id), 'تم إنشاء المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'saveBlogPost', description: 'حفظ — المنشورة بيروح لمسوّدتها والقارئ مابيشوفش لحد النشر' })
  async saveBlogPost(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int, description: 'اللي المحرّر شافه — BLOG_DRAFT_CONFLICT لو اتغيّر' }) revision: number,
    @Args('input') input: BlogPostContentInput,
  ): Promise<BlogPostResponse> {
    await this.saveBlogPostService.execute(spaceOf(platform), id, userOf(user), revision, input);
    return this.respond(platform, id, 'تم حفظ المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'discardBlogPostDraft', description: 'تجاهل التعديلات اللي ماتنشرتش' })
  async discardBlogPostDraft(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
  ): Promise<BlogPostResponse> {
    await this.publishBlogPostService.discardDraft(spaceOf(platform), id, revision);
    return this.respond(platform, id, 'تم تجاهل التعديلات');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'changeBlogPostSlug', description: 'تغيير الرابط — القديم بيتحوّل للجديد' })
  async changeBlogPostSlug(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('id', { type: () => ID }) id: string,
    @Args('slug') slug: string,
  ): Promise<BlogPostResponse> {
    const post = await this.updateBlogPostSettingsService.changeSlug(spaceOf(platform), id, slug);
    if (post.publishedAt) await this.purge(platform);
    return this.respond(platform, id, 'تم تغيير الرابط');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'setBlogPostFeatured', description: 'تثبيت المقالة أول المدوّنة' })
  async setBlogPostFeatured(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('id', { type: () => ID }) id: string,
    @Args('featured', { type: () => Boolean }) featured: boolean,
  ): Promise<BlogPostResponse> {
    const post = await this.updateBlogPostSettingsService.setFeatured(spaceOf(platform), id, featured);
    if (post.publishedAt) await this.purge(platform);
    return this.respond(platform, id, featured ? 'تم تثبيت المقالة' : 'تم إلغاء التثبيت');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_PUBLISH)
  @Mutation(() => BlogPostResponse, { name: 'publishBlogPost', description: 'نشر (أو نشر التعديلات) — `at` في المستقبل = جدولة' })
  async publishBlogPost(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('at', { type: () => Date, nullable: true }) at: Date | null,
  ): Promise<BlogPostResponse> {
    const result = await this.publishBlogPostService.execute(spaceOf(platform), id, userOf(user), revision, at);
    if (result.post.publishedAt && result.post.publishedAt.getTime() <= Date.now()) await this.ensureBlogMenuLinkService.execute(String(platform._id));
    if (result.visibleChanged) await this.purge(platform);
    return this.respond(platform, id, at ? 'تمت جدولة المقالة' : 'تم نشر المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_PUBLISH)
  @Mutation(() => BlogPostResponse, { name: 'unpublishBlogPost', description: 'رجوع لمسوّدة — بتختفي من الموقع' })
  async unpublishBlogPost(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
  ): Promise<BlogPostResponse> {
    const result = await this.publishBlogPostService.unpublish(spaceOf(platform), id, userOf(user), revision);
    if (result.visibleChanged) await this.purge(platform);
    return this.respond(platform, id, 'تم إلغاء نشر المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_PUBLISH)
  @Mutation(() => BlogCountResponse, { name: 'deleteBlogPosts', description: 'نقل لسلّة المحذوف (بترجع خلال ٣٠ يومًا)' })
  async deleteBlogPosts(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('ids', { type: () => [ID] }) ids: string[],
  ): Promise<BlogCountResponse> {
    const result = await this.deleteBlogPostsService.execute(spaceOf(platform), (ids ?? []).slice(0, BLOG_LIMITS.bulk + 1));
    if (result.hadPublished) await this.purge(platform);
    return { success: true, message: 'تم نقل المقالات إلى سلّة المحذوف', count: result.deleted };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_PUBLISH)
  @Mutation(() => BlogPostResponse, { name: 'restoreBlogPost', description: 'استرجاع من سلّة المحذوف — بترجع مسوّدة' })
  async restoreBlogPost(@CurrentPlatform() platform: PlatformDocument, @Args('id', { type: () => ID }) id: string): Promise<BlogPostResponse> {
    await this.deleteBlogPostsService.restore(spaceOf(platform), id);
    return this.respond(platform, id, 'تم استرجاع المقالة');
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogCategoryResponse, { name: 'saveBlogCategory', description: 'إنشاء قسم أو تعديله' })
  async saveBlogCategory(@CurrentPlatform() platform: PlatformDocument, @Args('input') input: SaveBlogCategoryInput): Promise<BlogCategoryResponse> {
    const row = await this.saveBlogCategoryService.execute(spaceOf(platform), {
      ...input,
      locale: null,
      seo: { title: input.seoTitle, description: input.seoDescription },
    });
    await this.purge(platform);
    const images = await this.presenter.images(row.cover);
    return { success: true, message: 'تم حفظ القسم', category: this.presenter.category(images, row.toObject()) };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogCountResponse, { name: 'moveBlogCategoryPosts', description: 'نقل كل مقالات قسم لقسم تاني (أو بدون قسم)' })
  async moveBlogCategoryPosts(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('from', { type: () => ID }) from: string,
    @Args('to', { type: () => ID, nullable: true }) to: string | null,
  ): Promise<BlogCountResponse> {
    const count = await this.saveBlogCategoryService.movePosts(spaceOf(platform), from, to);
    await this.purge(platform);
    return { success: true, message: 'تم نقل المقالات', count };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteBlogCategory', description: 'حذف قسم فاضي — اللي فيه مقالات بيترفض' })
  async deleteBlogCategory(@CurrentPlatform() platform: PlatformDocument, @Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.saveBlogCategoryService.delete(spaceOf(platform), id);
    await this.purge(platform);
    return { success: true, message: 'تم حذف القسم' };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BlogAuthorResponse, { name: 'saveBlogAuthor', description: 'إضافة كاتب أو تعديله' })
  async saveBlogAuthor(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
    @Args('input') input: SaveBlogAuthorInput,
  ): Promise<BlogAuthorResponse> {
    const row = await this.saveBlogAuthorService.execute(spaceOf(platform), userOf(user), input);
    await this.purge(platform);
    const images = await this.presenter.images(row.avatar);
    return { success: true, message: 'تم حفظ الكاتب', author: this.presenter.author(images, row.toObject()) };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_BLOG_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteBlogAuthor', description: 'حذف كاتب — مقالاته بتفضل من غير كاتب' })
  async deleteBlogAuthor(@CurrentPlatform() platform: PlatformDocument, @Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.saveBlogAuthorService.delete(spaceOf(platform), id);
    await this.purge(platform);
    return { success: true, message: 'تم حذف الكاتب' };
  }

  private async respond(platform: PlatformDocument, id: string, message: string): Promise<BlogPostResponse> {
    const post = await this.findBlogPostsService.one(spaceOf(platform), id);
    const images = await this.presenter.images(post);
    return { success: true, message, post: this.presenter.detail(images, post) };
  }

  private purge(platform: PlatformDocument) {
    return this.purgePlatformCacheService.execute(String(platform._id));
  }
}
