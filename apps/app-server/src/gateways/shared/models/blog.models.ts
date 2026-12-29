import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { Allow, ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { SUPPORTED_LOCALES } from 'src/shared/constants';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { BaseResponse } from './base-response.model';
import { BLOG_LIMITS, BLOG_POST_FILTERS } from '@academyos/constants';

@ObjectType('BlogTag')
export class BlogTagModel {
  @Field(() => String) slug: string;
  @Field(() => String) label: string;
}

@ObjectType('BlogSeo')
export class BlogSeoModel {
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: 'مرجع الصورة (media:// أو site://)' }) image: string | null;
  @Field(() => String, { nullable: true, description: 'رابطها المحلول' }) imageUrl: string | null;
  @Field(() => Boolean) noindex: boolean;
}

@ObjectType('BlogRef')
export class BlogRefModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
}

@ObjectType('BlogPostContent')
export class BlogPostContentModel {
  @Field(() => String) title: string;
  @Field(() => String, { description: 'اللي الكاتب كتبه — فاضي = من المتن' }) excerpt: string;
  @Field(() => String, { nullable: true }) cover: string | null;
  @Field(() => String, { nullable: true }) coverUrl: string | null;
  @Field(() => JsonScalar, { description: 'البلوكات — صور بـ`url` محلول' }) body: unknown[];
  @Field(() => ID, { nullable: true }) categoryId: string | null;
  @Field(() => ID, { nullable: true }) authorId: string | null;
  @Field(() => [BlogTagModel]) tags: BlogTagModel[];
  @Field(() => BlogSeoModel) seo: BlogSeoModel;
  @Field(() => Date, { nullable: true, description: 'للمسوّدة: آخر حفظ' }) savedAt: Date | null;
}

@ObjectType('BlogPostDetail')
export class BlogPostDetailModel {
  @Field(() => ID) id: string;
  @Field(() => String) slug: string;
  @Field(() => [String]) previousSlugs: string[];
  @Field(() => String, { description: 'draft · scheduled · published — من التاريخ' }) state: string;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => Date, { nullable: true }) firstPublishedAt: Date | null;
  @Field(() => Date, { nullable: true }) contentUpdatedAt: Date | null;
  @Field(() => Boolean) featured: boolean;
  @Field(() => Int) views: number;
  @Field(() => Int) readingMinutes: number;
  @Field(() => Int, { description: 'بيتبعت مع كل كتابة — الكتابة مشروطة بيه' }) revision: number;
  @Field(() => String, { nullable: true }) locale: string | null;
  @Field(() => ID, { nullable: true }) translationOf: string | null;
  @Field(() => BlogRefModel, { nullable: true }) category: BlogRefModel | null;
  @Field(() => BlogRefModel, { nullable: true }) author: BlogRefModel | null;
  @Field(() => BlogPostContentModel, { description: 'اللي القارئ شايفه (أو المسوّدة الوحيدة لو ماتنشرتش)' }) content: BlogPostContentModel;
  @Field(() => BlogPostContentModel, { nullable: true, description: 'تعديلات على مقالة منشورة لسه ماتنشرتش' }) draft: BlogPostContentModel | null;
  @Field(() => String, { nullable: true }) updatedBy: string | null;
  @Field(() => Date) updatedAt: Date;
  @Field(() => Date, { nullable: true, description: 'في سلّة المحذوف' }) deletedAt: Date | null;
}

@ObjectType('BlogPostRow')
export class BlogPostRowModel {
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => String) state: string;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => Date) updatedAt: Date;
  @Field(() => Boolean) featured: boolean;
  @Field(() => Boolean, { description: 'فيه تعديلات ماتنشرتش' }) hasDraft: boolean;
  @Field(() => Int) views: number;
  @Field(() => Int) readingMinutes: number;
  @Field(() => String, { nullable: true }) coverUrl: string | null;
  @Field(() => BlogRefModel, { nullable: true }) category: BlogRefModel | null;
  @Field(() => BlogRefModel, { nullable: true }) author: BlogRefModel | null;
  @Field(() => String, { nullable: true }) locale: string | null;
  @Field(() => Date, { nullable: true }) deletedAt: Date | null;
}

@ObjectType('BlogPostCounts')
export class BlogPostCountsModel {
  @Field(() => Int) all: number;
  @Field(() => Int) published: number;
  @Field(() => Int) scheduled: number;
  @Field(() => Int) draft: number;
  @Field(() => Int) trash: number;
}

@ObjectType('BlogPostsResponse')
export class BlogPostsResponse extends BaseResponse {
  @Field(() => [BlogPostRowModel]) posts: BlogPostRowModel[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) pages: number;
  @Field(() => BlogPostCountsModel) counts: BlogPostCountsModel;
}

@ObjectType('BlogPostResponse')
export class BlogPostResponse extends BaseResponse {
  @Field(() => BlogPostDetailModel) post: BlogPostDetailModel;
}

@ObjectType('BlogCategoryItem')
export class BlogCategoryModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
  @Field(() => String) description: string;
  @Field(() => String, { nullable: true }) cover: string | null;
  @Field(() => String, { nullable: true }) coverUrl: string | null;
  @Field(() => Boolean) hidden: boolean;
  @Field(() => Int) order: number;
  @Field(() => Int, { description: 'المنشورة' }) postsCount: number;
  @Field(() => String, { nullable: true }) locale: string | null;
  @Field(() => String, { nullable: true }) seoTitle: string | null;
  @Field(() => String, { nullable: true }) seoDescription: string | null;
}

@ObjectType('BlogLink')
export class BlogLinkModel {
  @Field(() => String) label: string;
  @Field(() => String) href: string;
}

@ObjectType('BlogAuthorItem')
export class BlogAuthorModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
  @Field(() => String) title: string;
  @Field(() => String) bio: string;
  @Field(() => String, { nullable: true }) avatar: string | null;
  @Field(() => String, { nullable: true }) avatarUrl: string | null;
  @Field(() => [BlogLinkModel]) links: BlogLinkModel[];
  @Field(() => Int) postsCount: number;
}

@ObjectType('BlogTagCount')
export class BlogTagCountModel {
  @Field(() => String) slug: string;
  @Field(() => String) label: string;
  @Field(() => Int) count: number;
}

@ObjectType('BlogTaxonomyResponse')
export class BlogTaxonomyResponse extends BaseResponse {
  @Field(() => [BlogCategoryModel]) categories: BlogCategoryModel[];
  @Field(() => [BlogAuthorModel]) authors: BlogAuthorModel[];
  @Field(() => [BlogTagCountModel]) tags: BlogTagCountModel[];
}

@ObjectType('BlogCategoryResponse')
export class BlogCategoryResponse extends BaseResponse {
  @Field(() => BlogCategoryModel) category: BlogCategoryModel;
}

@ObjectType('BlogAuthorResponse')
export class BlogAuthorResponse extends BaseResponse {
  @Field(() => BlogAuthorModel) author: BlogAuthorModel;
}

@ObjectType('BlogCountResponse')
export class BlogCountResponse extends BaseResponse {
  @Field(() => Int) count: number;
}

@ObjectType('StoreBlogAuthor')
export class StoreBlogAuthorModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
  @Field(() => String) title: string;
  @Field(() => String) bio: string;
  @Field(() => String, { nullable: true }) avatar: string | null;
  @Field(() => [BlogLinkModel]) links: BlogLinkModel[];
}

@ObjectType('StoreBlogPostSummary')
export class StoreBlogPostSummaryModel {
  @Field(() => ID) id: string;
  @Field(() => String) slug: string;
  @Field(() => String) title: string;
  @Field(() => String) excerpt: string;
  @Field(() => String, { nullable: true, description: 'رابط محلول' }) cover: string | null;
  @Field(() => BlogRefModel, { nullable: true }) category: BlogRefModel | null;
  @Field(() => StoreBlogAuthorModel, { nullable: true }) author: StoreBlogAuthorModel | null;
  @Field(() => [BlogTagModel]) tags: BlogTagModel[];
  @Field(() => Date) publishedAt: Date;
  @Field(() => Date, { description: '«آخر تحديث» — بيتحرّك مع النصّ بس' }) updatedAt: Date;
  @Field(() => Int) readingMinutes: number;
  @Field(() => Boolean) featured: boolean;
}

@ObjectType('StoreBlogSeo')
export class StoreBlogSeoModel {
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: 'رابط محلول — الغايب = الغلاف' }) image: string | null;
  @Field(() => Boolean) noindex: boolean;
}

@ObjectType('StoreBlogPost')
export class StoreBlogPostModel extends StoreBlogPostSummaryModel {
  @Field(() => JsonScalar, { description: 'البلوكات — الصور روابط، والكورس بكارته (`courseCard`) لو منشور' }) body: unknown[];
  @Field(() => StoreBlogSeoModel) seo: StoreBlogSeoModel;
}

@ObjectType('StoreBlogCategory')
export class StoreBlogCategoryModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
  @Field(() => String) description: string;
  @Field(() => String, { nullable: true }) cover: string | null;
  @Field(() => String, { nullable: true }) seoTitle: string | null;
  @Field(() => String, { nullable: true }) seoDescription: string | null;
  @Field(() => Int, { nullable: true }) postsCount: number | null;
}

@ObjectType('StoreBlogListResponse')
export class StoreBlogListResponse extends BaseResponse {
  @Field(() => [StoreBlogPostSummaryModel]) posts: StoreBlogPostSummaryModel[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) pages: number;
  @Field(() => StoreBlogCategoryModel, { nullable: true }) category: StoreBlogCategoryModel | null;
  @Field(() => BlogTagModel, { nullable: true }) tag: BlogTagModel | null;
  @Field(() => StoreBlogAuthorModel, { nullable: true }) author: StoreBlogAuthorModel | null;
  @Field(() => [StoreBlogCategoryModel], { description: 'الأقسام اللي فيها مقالات — للفلتر' }) categories: StoreBlogCategoryModel[];
  @Field(() => Boolean, { description: 'القسم أو الوسم أو الكاتب مش موجود — ٤٠٤' }) notFound: boolean;
}

@ObjectType('StoreBlogTranslation')
export class StoreBlogTranslationModel {
  @Field(() => String) slug: string;
  @Field(() => String) locale: string;
}

@ObjectType('StoreBlogPostResponse')
export class StoreBlogPostResponse extends BaseResponse {
  @Field(() => StoreBlogPostModel, { nullable: true, description: 'فاضي = مش موجودة للقارئ (أو تحويل)' }) post: StoreBlogPostModel | null;
  @Field(() => [StoreBlogPostSummaryModel]) related: StoreBlogPostSummaryModel[];
  @Field(() => String, { nullable: true, description: 'رابط قديم — الرابط الحالي للتحويل ٣٠١' }) redirect: string | null;
  @Field(() => StoreBlogTranslationModel, { nullable: true, description: 'مدوّنة أكاديمي أو إس: نفس المقالة باللغة التانية' })
  translation: StoreBlogTranslationModel | null;
}

@ObjectType('StoreBlogFeedResponse')
export class StoreBlogFeedResponse extends BaseResponse {
  @Field(() => [StoreBlogPostSummaryModel]) posts: StoreBlogPostSummaryModel[];
}

@InputType('BlogSeoInput')
export class BlogSeoInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.seoTitle) title?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.seoDescription) description?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) image?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() noindex?: boolean | null;
}

@InputType('BlogPostContentInput')
export class BlogPostContentInput {
  @Field(() => String) @IsString() @MaxLength(BLOG_LIMITS.title * 2) title: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.excerpt * 2) excerpt?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) cover?: string | null;
  @Field(() => JsonScalar, { description: 'البلوكات — `BLOG_BLOCK_TYPES`' }) @Allow() body: unknown;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() category?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() author?: string | null;
  @Field(() => [String], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(BLOG_LIMITS.tags * 3) @IsString({ each: true }) tags?: string[] | null;
  @Field(() => BlogSeoInput, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => BlogSeoInput) seo?: BlogSeoInput | null;
}

@InputType('CreateBlogPostInput')
export class CreateBlogPostInput extends BlogPostContentInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.slug * 2) slug?: string | null;
  @Field(() => String, { nullable: true, description: 'مدوّنة أكاديمي أو إس بس: ar · en' }) @IsOptional() @IsIn([...SUPPORTED_LOCALES]) locale?: string | null;
}

@InputType('BlogPostsFilterInput')
export class BlogPostsFilterInput {
  @Field(() => String, { nullable: true, description: BLOG_POST_FILTERS.join(' · ') }) @IsOptional() @IsIn([...BLOG_POST_FILTERS]) filter?: (typeof BLOG_POST_FILTERS)[number] | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) search?: string | null;
  @Field(() => String, { nullable: true, description: 'معرّف قسم، أو none' }) @IsOptional() @IsString() category?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() author?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...SUPPORTED_LOCALES]) locale?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) limit?: number | null;
  @Field(() => [String], { nullable: true, description: 'المختار أول الصفحة الأولى' }) @IsOptional() @IsArray() @ArrayMaxSize(50) @IsString({ each: true }) selected?: string[] | null;
}

@InputType('SaveBlogCategoryInput')
export class SaveBlogCategoryInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(BLOG_LIMITS.categoryName * 2) name: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.slug * 2) slug?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.categoryDescription * 2) description?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) cover?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() hidden?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.seoTitle) seoTitle?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.seoDescription) seoDescription?: string | null;
  @Field(() => String, { nullable: true, description: 'مدوّنة أكاديمي أو إس بس' }) @IsOptional() @IsIn([...SUPPORTED_LOCALES]) locale?: string | null;
}

@InputType('BlogLinkInput')
export class BlogLinkInput {
  @Field(() => String) @IsString() @MaxLength(BLOG_LIMITS.ctaLabel) label: string;
  @Field(() => String) @IsString() @MaxLength(600) href: string;
}

@InputType('SaveBlogAuthorInput')
export class SaveBlogAuthorInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(BLOG_LIMITS.authorName * 2) name: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.slug * 2) slug?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.authorTitle * 2) title?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(BLOG_LIMITS.authorBio * 2) bio?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) avatar?: string | null;
  @Field(() => [BlogLinkInput], { nullable: true })
  @IsOptional() @IsArray() @ArrayMaxSize(BLOG_LIMITS.authorLinks * 2) @ValidateNested({ each: true }) @Type(() => BlogLinkInput)
  links?: BlogLinkInput[] | null;
}

@ObjectType('BlogAnalyticsTotals')
export class BlogAnalyticsTotalsModel {
  @Field(() => Int) views: number;
  @Field(() => Int) previousViews: number;
  @Field(() => Int) orders: number;
  @Field(() => Int) previousOrders: number;
  @Field(() => Float) revenueMinor: number;
  @Field(() => Float) previousRevenueMinor: number;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Int, { description: 'مقالات اتنشرت لأول مرّة في الفترة' }) published: number;
}

@ObjectType('BlogPostPerformance')
export class BlogPostPerformanceModel {
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => Boolean) deleted: boolean;
  @Field(() => Int, { description: 'مشاهدات فريدة في الفترة' }) views: number;
  @Field(() => Int, { description: 'طلبات مدفوعة في الفترة جت من المقالة' }) orders: number;
  @Field(() => Float) revenueMinor: number;
  @Field(() => Float, { nullable: true, description: 'طلبات لكل ١٠٠ مشاهدة — فاضي من غير مشاهدات' }) conversion: number | null;
}

@ObjectType('BlogAnalytics')
export class BlogAnalyticsModel {
  @Field(() => String) period: string;
  @Field(() => [String]) days: string[];
  @Field(() => [Int]) views: number[];
  @Field(() => BlogAnalyticsTotalsModel) totals: BlogAnalyticsTotalsModel;
  @Field(() => [BlogPostPerformanceModel]) posts: BlogPostPerformanceModel[];
}

@ObjectType('BlogAnalyticsResponse')
export class BlogAnalyticsResponse extends BaseResponse {
  @Field(() => BlogAnalyticsModel) data: BlogAnalyticsModel;
}
