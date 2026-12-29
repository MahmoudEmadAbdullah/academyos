import { Injectable } from '@nestjs/common';
import { DiscardPageDraftsService } from '../../theme-pages/services';
import { FindEditableThemeService } from './find-editable-theme.service';

@Injectable()
export class DiscardThemeChangesService {
  constructor(
    private readonly findEditableThemeService: FindEditableThemeService,
    private readonly discardPageDraftsService: DiscardPageDraftsService,
  ) {}

  async execute(platformId: string): Promise<{ discardedPages: number }> {
    const { platformTheme } = await this.findEditableThemeService.execute(platformId);

    platformTheme.draftDesignTokens = null;
    platformTheme.draftSettings = null;
    await platformTheme.save();

    const discardedPages = await this.discardPageDraftsService.execute(platformTheme._id as never);

    return { discardedPages };
  }
}
