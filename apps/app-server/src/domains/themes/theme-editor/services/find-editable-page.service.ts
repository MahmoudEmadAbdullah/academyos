import { Injectable } from '@nestjs/common';
import { EnsurePageDraftService } from '../../theme-pages/services';
import { EditablePage } from '../dto/editor.dto';
import { FindEditableThemeService } from './find-editable-theme.service';

@Injectable()
export class FindEditablePageService {
  constructor(
    private readonly findEditableThemeService: FindEditableThemeService,
    private readonly ensurePageDraftService: EnsurePageDraftService,
  ) {}

  async execute(platformId: string, pageKey: string): Promise<EditablePage> {
    const context = await this.findEditableThemeService.execute(platformId);
    const page = await this.ensurePageDraftService.execute(context.platformTheme._id as never, pageKey);

    return { ...context, page };
  }
}
