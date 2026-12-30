import { Injectable, Logger } from '@nestjs/common';
import { FindDefaultThemeVersionService } from '../../themes/services';
import { PlatformThemeDocument } from '../schemas/platform-theme.schema';
import { ActivateThemeService } from './activate-theme.service';

@Injectable()
export class ActivateDefaultThemeService {
  private readonly logger = new Logger(ActivateDefaultThemeService.name);

  constructor(
    private readonly findDefaultThemeVersionService: FindDefaultThemeVersionService,
    private readonly activateThemeService: ActivateThemeService,
  ) {}

  async execute(platformId: string): Promise<PlatformThemeDocument | null> {
    try {
      const { theme, version } = await this.findDefaultThemeVersionService.execute();

      return await this.activateThemeService.execute({
        platform: platformId,
        theme: String(theme._id),
        themeVersion: String(version._id),
      });
    } catch (error) {
      this.logger.warn(`تعذّر تفعيل القالب الافتراضي للمنصة ${platformId}: ${(error as Error).message}`);
      return null;
    }
  }
}
