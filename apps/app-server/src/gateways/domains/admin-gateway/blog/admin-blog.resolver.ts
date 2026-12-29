import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import {
  CreateBlogPostService,
  DeleteBlogPostsService,
  FindBlogPostsService,
  FindBlogTaxonomyService,
  PublishBlogPostService,
  SaveBlogAuthorService,
  SaveBlogCategoryService,
  SaveBlogPostService,
  UpdateBlogPostSettingsService,
} from 'src/domains/blog/blog/services';
import { CreateUploadUrlService } from 'src/domains/cdn/storage/services';
import { PurgeSiteCacheService } from 'src/domains/site/site-cache/services';
import { BlogPresenterService } from 'src/gateways/shared/blog/blog-presenter.service';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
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
import { BLOG_SITE_SPACE, SITE_BLOG_CACHE_TAG, SUPPORTED_LOCALES } from 'src/shared/constants';
import { BLOG_LIMITS, THEME_COVER_MAX_BYTES, THEME_COVER_MIMES } from '@academyos/constants';
import { AdminScope, UploadPurpose } from '@academyos/enums';

const SPACE = BLOG_SITE_SPACE;
const userOf = (user: { _id: unknown } | null | undefined) => (user ? String(user._id) : null);

@InputType('AdminBlogImageUploadInput')
export class AdminBlogImageUploadInput {
  @Field(() => String, { description: 'jpeg أو png أو webp' }) @IsIn([...THEME_COVER_MIMES]) mimetype: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(THEME_COVER_MAX_BYTES) sizeInBytes: number;
}

@ObjectType('AdminBlogImageUploadResponse')
export class AdminBlogImageUploadResponse extends BaseResponse {
  @Field(() => String, { description: 'PUT الملف هنا بنفس النوع والحجم' }) uploadUrl: string;
  @Field(() => String, { description: 'المرجع اللي بيتحطّ في المقالة (site://…)' }) ref: string;
  @Field(() => String, { description: 'الرابط العامّ بعد الرفع — للمعاينة' }) url: string;
  @Field(() => Int) expiresInSec: number;
}

@Resolver()
export class AdminBlogResolver {
  constructor(
    private readonly findBlogPostsService: FindBlogPostsService,
    private readonly findBlogTaxonomyService: FindBlogTaxonomyService,
    private readonly createBlogPostService: CreateBlogPostService,
    private readonly saveBlogPostService: SaveBlogPostService,
    private readonly publishBlogPostService: PublishBlogPostService,
    private readonly updateBlogPostSettingsService: UpdateBlogPostSettingsService,
    private readonly deleteBlogPostsService: DeleteBlogPostsService,
    private readonly saveBlogCategoryService: SaveBlogCategoryService,
    private readonly saveBlogAuthorService: SaveBlogAuthorService,
    private readonly createUploadUrlService: CreateUploadUrlService,
    private readonly presenter: BlogPresenterService,
    private readonly purgeSiteCacheService: PurgeSiteCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_READ)
  @Query(() => BlogPostsResponse, { name: 'adminBlogPosts', description: 'مقالات مدوّنة أكاديمي أو إس بكل حالاتها' })
  async adminBlogPosts(@Args('input', { type: () => BlogPostsFilterInput, nullable: true }) input: BlogPostsFilterInput | null): Promise<BlogPostsResponse> {
    const result = await this.findBlogPostsService.execute(SPACE, input ?? {});
    const images = await this.presenter.images(result.rows.map((row) => [row.cover, (row.draft as { cover?: string } | null)?.cover]));
    return { success: true, message: 'تم جلب المقالات', posts: result.rows.map((row) => this.presenter.row(images, row)), total: result.total, page: result.page, pages: result.pages, counts: result.counts };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_READ)
  @Query(() => BlogPostResponse, { name: 'adminBlogPost', description: 'مقالة كاملة للمحرّر' })
  async adminBlogPost(@Args('id', { type: () => ID }) id: string): Promise<BlogPostResponse> {
    return this.respond(id, 'تم جلب المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_READ)
  @Query(() => BlogTaxonomyResponse, { name: 'adminBlogTaxonomy', description: 'الأقسام (بلغة اختياريًا) والكتّاب والوسوم' })
  async adminBlogTaxonomy(@Args('locale', { type: () => String, nullable: true }) locale: string | null): Promise<BlogTaxonomyResponse> {
    const lang = (SUPPORTED_LOCALES as readonly string[]).includes(locale ?? '') ? locale : null;
    const [categories, authors, tags] = await Promise.all([
      this.findBlogTaxonomyService.categories(SPACE, lang),
      this.findBlogTaxonomyService.authors(SPACE),
      this.findBlogTaxonomyService.tags(SPACE, lang),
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

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'createAdminBlogPost', description: 'مقالة جديدة بلغة — بتبدأ مسوّدة' })
  async createAdminBlogPost(@CurrentUser() user: { _id: unknown }, @Args('input') input: CreateBlogPostInput): Promise<BlogPostResponse> {
    const post = await this.createBlogPostService.execute(SPACE, userOf(user), input);
    return this.respond(String(post._id), 'تم إنشاء المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'saveAdminBlogPost', description: 'حفظ — المنشورة بيروح لمسوّدتها' })
  async saveAdminBlogPost(
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('input') input: BlogPostContentInput,
  ): Promise<BlogPostResponse> {
    await this.saveBlogPostService.execute(SPACE, id, userOf(user), revision, input);
    return this.respond(id, 'تم حفظ المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'discardAdminBlogPostDraft', description: 'تجاهل التعديلات اللي ماتنشرتش' })
  async discardAdminBlogPostDraft(@Args('id', { type: () => ID }) id: string, @Args('revision', { type: () => Int }) revision: number): Promise<BlogPostResponse> {
    await this.publishBlogPostService.discardDraft(SPACE, id, revision);
    return this.respond(id, 'تم تجاهل التعديلات');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'publishAdminBlogPost', description: 'نشر — `at` في المستقبل = جدولة' })
  async publishAdminBlogPost(
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('at', { type: () => Date, nullable: true }) at: Date | null,
  ): Promise<BlogPostResponse> {
    const result = await this.publishBlogPostService.execute(SPACE, id, userOf(user), revision, at);
    if (result.visibleChanged) await this.purge();
    return this.respond(id, at ? 'تمت جدولة المقالة' : 'تم نشر المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'unpublishAdminBlogPost', description: 'رجوع لمسوّدة' })
  async unpublishAdminBlogPost(
    @CurrentUser() user: { _id: unknown },
    @Args('id', { type: () => ID }) id: string,
    @Args('revision', { type: () => Int }) revision: number,
  ): Promise<BlogPostResponse> {
    const result = await this.publishBlogPostService.unpublish(SPACE, id, userOf(user), revision);
    if (result.visibleChanged) await this.purge();
    return this.respond(id, 'تم إلغاء نشر المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'changeAdminBlogPostSlug', description: 'تغيير الرابط — القديم بيتحوّل' })
  async changeAdminBlogPostSlug(@Args('id', { type: () => ID }) id: string, @Args('slug') slug: string): Promise<BlogPostResponse> {
    const post = await this.updateBlogPostSettingsService.changeSlug(SPACE, id, slug);
    if (post.publishedAt) await this.purge();
    return this.respond(id, 'تم تغيير الرابط');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'setAdminBlogPostFeatured', description: 'تثبيت المقالة أول المدوّنة' })
  async setAdminBlogPostFeatured(@Args('id', { type: () => ID }) id: string, @Args('featured', { type: () => Boolean }) featured: boolean): Promise<BlogPostResponse> {
    const post = await this.updateBlogPostSettingsService.setFeatured(SPACE, id, featured);
    if (post.publishedAt) await this.purge();
    return this.respond(id, featured ? 'تم تثبيت المقالة' : 'تم إلغاء التثبيت');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'linkAdminBlogTranslation', description: 'ربط المقالة بنظيرتها في اللغة التانية (other فاضي = فكّ الربط)' })
  async linkAdminBlogTranslation(@Args('id', { type: () => ID }) id: string, @Args('other', { type: () => ID, nullable: true }) other: string | null): Promise<BlogPostResponse> {
    await this.updateBlogPostSettingsService.linkTranslation(SPACE, id, other);
    await this.purge();
    return this.respond(id, other ? 'تم ربط الترجمة' : 'تم فكّ الربط');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogCountResponse, { name: 'deleteAdminBlogPosts', description: 'نقل لسلّة المحذوف' })
  async deleteAdminBlogPosts(@Args('ids', { type: () => [ID] }) ids: string[]): Promise<BlogCountResponse> {
    const result = await this.deleteBlogPostsService.execute(SPACE, (ids ?? []).slice(0, BLOG_LIMITS.bulk + 1));
    if (result.hadPublished) await this.purge();
    return { success: true, message: 'تم نقل المقالات إلى سلّة المحذوف', count: result.deleted };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogPostResponse, { name: 'restoreAdminBlogPost', description: 'استرجاع من سلّة المحذوف — بترجع مسوّدة' })
  async restoreAdminBlogPost(@Args('id', { type: () => ID }) id: string): Promise<BlogPostResponse> {
    await this.deleteBlogPostsService.restore(SPACE, id);
    return this.respond(id, 'تم استرجاع المقالة');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogCategoryResponse, { name: 'saveAdminBlogCategory', description: 'إنشاء قسم أو تعديله (بلغة)' })
  async saveAdminBlogCategory(@Args('input') input: SaveBlogCategoryInput): Promise<BlogCategoryResponse> {
    const row = await this.saveBlogCategoryService.execute(SPACE, { ...input, seo: { title: input.seoTitle, description: input.seoDescription } });
    const images = await this.presenter.images(row.cover);
    await this.purge();
    return { success: true, message: 'تم حفظ القسم', category: this.presenter.category(images, row.toObject()) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogCountResponse, { name: 'moveAdminBlogCategoryPosts', description: 'نقل مقالات قسم لقسم تاني' })
  async moveAdminBlogCategoryPosts(@Args('from', { type: () => ID }) from: string, @Args('to', { type: () => ID, nullable: true }) to: string | null): Promise<BlogCountResponse> {
    const count = await this.saveBlogCategoryService.movePosts(SPACE, from, to);
    await this.purge();
    return { success: true, message: 'تم نقل المقالات', count };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteAdminBlogCategory', description: 'حذف قسم فاضي' })
  async deleteAdminBlogCategory(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.saveBlogCategoryService.delete(SPACE, id);
    await this.purge();
    return { success: true, message: 'تم حذف القسم' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BlogAuthorResponse, { name: 'saveAdminBlogAuthor', description: 'إضافة كاتب أو تعديله' })
  async saveAdminBlogAuthor(@CurrentUser() user: { _id: unknown }, @Args('input') input: SaveBlogAuthorInput): Promise<BlogAuthorResponse> {
    const row = await this.saveBlogAuthorService.execute(SPACE, userOf(user), input);
    const images = await this.presenter.images(row.avatar);
    await this.purge();
    return { success: true, message: 'تم حفظ الكاتب', author: this.presenter.author(images, row.toObject()) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteAdminBlogAuthor', description: 'حذف كاتب — مقالاته بتفضل من غير كاتب' })
  async deleteAdminBlogAuthor(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.saveBlogAuthorService.delete(SPACE, id);
    await this.purge();
    return { success: true, message: 'تم حذف الكاتب' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BLOG_WRITE)
  @Mutation(() => AdminBlogImageUploadResponse, { name: 'createAdminBlogImageUpload', description: 'رابط موقّع لرفع صورة للمدوّنة' })
  async createAdminBlogImageUpload(@Args('input') input: AdminBlogImageUploadInput): Promise<AdminBlogImageUploadResponse> {
    const upload = await this.createUploadUrlService.execute({ purpose: UploadPurpose.SITE_BLOG_IMAGE, scope: {}, mimetype: input.mimetype, sizeInBytes: input.sizeInBytes });
    const ref = `site://${upload.key}`;
    const images = await this.presenter.images(ref);
    return { success: true, message: 'ارفع الصورة على الرابط', uploadUrl: upload.uploadUrl, ref, url: images.get(ref) ?? '', expiresInSec: upload.expiresInSec };
  }

  private purge(): Promise<void> {
    return this.purgeSiteCacheService.execute([SITE_BLOG_CACHE_TAG]);
  }

  private async respond(id: string, message: string): Promise<BlogPostResponse> {
    const post = await this.findBlogPostsService.one(SPACE, id);
    const images = await this.presenter.images(post);
    return { success: true, message, post: this.presenter.detail(images, post) };
  }
}
