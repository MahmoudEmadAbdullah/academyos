import { Injectable } from '@nestjs/common';
import { PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { FindEditableThemeService } from './find-editable-theme.service';

export interface UpdateThemeSettingsInput {
  designTokens?: Record<string, unknown>;
  settings?: Record<string, unknown>;
}

@Injectable()
export class UpdateThemeSettingsService {
  constructor(private readonly findEditableThemeService: FindEditableThemeService) {}

  async execute(platformId: string, input: UpdateThemeSettingsInput): Promise<PlatformThemeDocument> {
    const { platformTheme } = await this.findEditableThemeService.execute(platformId);

    if (input.designTokens) {
      platformTheme.draftDesignTokens = this.merge(
        platformTheme.draftDesignTokens ?? platformTheme.designTokens,
        input.designTokens,
      );
      platformTheme.markModified('draftDesignTokens');
    }

    if (input.settings) {
      platformTheme.draftSettings = {
        ...(platformTheme.draftSettings ?? platformTheme.settings ?? {}),
        ...input.settings,
      };
      platformTheme.markModified('draftSettings');
    }

    return platformTheme.save();
  }

  private merge(
    base: Record<string, unknown>,
    patch: Record<string, unknown>,
  ): Record<string, unknown> {
    const result = { ...base };

    for (const [group, value] of Object.entries(patch)) {
      const current = result[group];
      result[group] =
        current && typeof current === 'object' && value && typeof value === 'object'
          ? { ...(current as object), ...(value as object) }
          : value;
    }

    return result;
  }
}
