import { Injectable } from '@nestjs/common';
import { PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { FindEditableThemeService } from './find-editable-theme.service';

@Injectable()
export class ResetThemeToDefaultsService {
  constructor(private readonly findEditableThemeService: FindEditableThemeService) {}

  async execute(platformId: string): Promise<PlatformThemeDocument> {
    const { platformTheme, version } = await this.findEditableThemeService.execute(platformId);

    platformTheme.draftDesignTokens = version.designTokens;
    platformTheme.draftSettings = version.defaultSettings;
    platformTheme.markModified('draftDesignTokens');
    platformTheme.markModified('draftSettings');

    return platformTheme.save();
  }
}
