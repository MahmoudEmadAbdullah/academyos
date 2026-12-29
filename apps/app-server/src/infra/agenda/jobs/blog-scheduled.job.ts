import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { AnnounceScheduledBlogPostsService } from 'src/domains/blog/blog/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { platformOfSpace } from 'src/domains/blog/blog/utils/blog-space.util';
import { PurgeSiteCacheService } from 'src/domains/site/site-cache/services';
import { EnsureBlogMenuLinkService } from 'src/domains/navigation/menus/services';
import { BLOG_SITE_SPACE, SITE_BLOG_CACHE_TAG } from 'src/shared/constants';

@Injectable()
export class BlogScheduledJob {
  static readonly jobName = 'blog-scheduled';
  static readonly interval = '1 minute';

  private readonly logger = new Logger(BlogScheduledJob.name);

  constructor(
    private readonly announceScheduledBlogPostsService: AnnounceScheduledBlogPostsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
    private readonly purgeSiteCacheService: PurgeSiteCacheService,
    private readonly ensureBlogMenuLinkService: EnsureBlogMenuLinkService,
  ) {}

  define(agenda: Agenda): void {
    agenda.define(BlogScheduledJob.jobName, { lockLifetime: 50_000 }, async () => {
      try {
        const spaces = await this.announceScheduledBlogPostsService.execute();
        const platforms = spaces.map(platformOfSpace).filter((id): id is string => Boolean(id));
        await Promise.all(platforms.map((id) => this.ensureBlogMenuLinkService.execute(id)));
        await Promise.all([
          ...platforms.map((id) => this.purgePlatformCacheService.execute(id)),
          ...(spaces.includes(BLOG_SITE_SPACE) ? [this.purgeSiteCacheService.execute([SITE_BLOG_CACHE_TAG])] : []),
        ]);
        if (spaces.length) this.logger.log(`blog scheduled posts went live · ${spaces.length} spaces`);
      } catch (error) {
        this.logger.error(`blog-scheduled failed · ${(error as Error).message}`);
      }
    });
  }
}
