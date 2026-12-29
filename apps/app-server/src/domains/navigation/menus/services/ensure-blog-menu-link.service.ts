import { Injectable, Logger } from '@nestjs/common';
import { ClaimBlogMenuLinkService } from 'src/domains/blog/blog/services';
import { FindDefaultPlatformLanguageService } from 'src/domains/platforms/platform-languages/services';
import { BLOG_PATHS, blogSpaceOfPlatform } from 'src/shared/constants';
import { AddMenuLinkService } from './add-menu-link.service';
import { EnsureDefaultMenusService } from './ensure-default-menus.service';

const MENUS = ['main-menu', 'footer-menu'];
const TITLE: Record<string, string> = { ar: 'المدوّنة', en: 'Blog' };

@Injectable()
export class EnsureBlogMenuLinkService {
  private readonly logger = new Logger(EnsureBlogMenuLinkService.name);

  constructor(
    private readonly claimBlogMenuLinkService: ClaimBlogMenuLinkService,
    private readonly addMenuLinkService: AddMenuLinkService,
    private readonly ensureDefaultMenusService: EnsureDefaultMenusService,
    private readonly findDefaultPlatformLanguageService: FindDefaultPlatformLanguageService,
  ) {}

  async execute(platformId: string): Promise<boolean> {
    try {
      await this.ensureDefaultMenusService.execute(platformId);
      if (!(await this.claimBlogMenuLinkService.execute(blogSpaceOfPlatform(platformId)))) return false;
      const language = await this.findDefaultPlatformLanguageService.execute(platformId).catch(() => null);
      const title = TITLE[language?.locale ?? 'ar'] ?? TITLE.ar;
      const added = await Promise.all(MENUS.map((handle) => this.addMenuLinkService.execute(platformId, handle, { title, url: BLOG_PATHS.index })));
      return added.some(Boolean);
    } catch (error) {
      this.logger.warn(`blog menu link failed · ${platformId} · ${(error as Error).message}`);
      return false;
    }
  }
}
