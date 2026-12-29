import { Injectable, Logger } from '@nestjs/common';
import { PurgePlatformCacheService } from '../../storefront-cache/services';
import { PublishPageDraftsService } from '../../theme-pages/services';
import { FindEditableThemeService } from './find-editable-theme.service';

export interface PublishResult {
  publishedPages: number;
  publishedSettings: boolean;
}

@Injectable()
export class PublishThemeChangesService {
  private readonly logger = new Logger(PublishThemeChangesService.name);

  constructor(
    private readonly findEditableThemeService: FindEditableThemeService,
    private readonly publishPageDraftsService: PublishPageDraftsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  async execute(platformId: string): Promise<PublishResult> {
    const { platformTheme } = await this.findEditableThemeService.execute(platformId);

    const publishedSettings =
      platformTheme.draftDesignTokens !== null || platformTheme.draftSettings !== null;

    if (platformTheme.draftDesignTokens !== null) {
      platformTheme.designTokens = platformTheme.draftDesignTokens;
      platformTheme.draftDesignTokens = null;
    }
    if (platformTheme.draftSettings !== null) {
      platformTheme.settings = platformTheme.draftSettings;
      platformTheme.draftSettings = null;
    }

    platformTheme.lastPublishedAt = new Date();
    await platformTheme.save();

    const publishedPages = await this.publishPageDraftsService.execute(platformTheme._id as never);

    await this.purgePlatformCacheService.execute(platformId);

    this.logger.log(`theme published · platform=${platformId} pages=${publishedPages}`);

    return { publishedPages, publishedSettings };
  }
}
