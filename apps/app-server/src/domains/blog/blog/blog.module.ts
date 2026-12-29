import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlogAuthor, BlogAuthorSchema } from './schemas/blog-author.schema';
import { BlogCategory, BlogCategorySchema } from './schemas/blog-category.schema';
import { BlogPostView, BlogPostViewSchema } from './schemas/blog-post-view.schema';
import { BlogPostDaily, BlogPostDailySchema } from './schemas/blog-post-daily.schema';
import { BlogSpaceState, BlogSpaceStateSchema } from './schemas/blog-space-state.schema';
import { BlogPost, BlogPostSchema } from './schemas/blog-post.schema';
import {
  AnnounceScheduledBlogPostsService,
  ClaimBlogMenuLinkService,
  CreateBlogPostService,
  DeleteBlogPostsService,
  FindBlogPostsService,
  FindBlogTaxonomyService,
  FindStoreBlogService,
  GetBlogAnalyticsService,
  PrepareBlogContentService,
  PublishBlogPostService,
  RecomputeBlogCountsService,
  RecordBlogPostViewService,
  SaveBlogAuthorService,
  SaveBlogCategoryService,
  SaveBlogPostService,
  UpdateBlogPostSettingsService,
} from './services';

const services = [
  AnnounceScheduledBlogPostsService,
  ClaimBlogMenuLinkService,
  CreateBlogPostService,
  DeleteBlogPostsService,
  FindBlogPostsService,
  FindBlogTaxonomyService,
  FindStoreBlogService,
  GetBlogAnalyticsService,
  PrepareBlogContentService,
  PublishBlogPostService,
  RecomputeBlogCountsService,
  RecordBlogPostViewService,
  SaveBlogAuthorService,
  SaveBlogCategoryService,
  SaveBlogPostService,
  UpdateBlogPostSettingsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BlogPost.name, schema: BlogPostSchema },
      { name: BlogCategory.name, schema: BlogCategorySchema },
      { name: BlogAuthor.name, schema: BlogAuthorSchema },
      { name: BlogPostView.name, schema: BlogPostViewSchema },
      { name: BlogPostDaily.name, schema: BlogPostDailySchema },
      { name: BlogSpaceState.name, schema: BlogSpaceStateSchema },
    ]),
  ],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class BlogModule {}
