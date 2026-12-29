import { Injectable } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

export interface UpdatePageMetaInput {
  title?: string;
  seo?: { title?: string | null; description?: string | null; image?: string | null };
}

@Injectable()
export class UpdatePageMetaService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    input: UpdatePageMetaInput,
  ): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);

    const $set: Record<string, unknown> = {};

    if (input.title !== undefined) $set.title = input.title.trim();

    if (input.seo) {
      for (const [key, value] of Object.entries(input.seo)) {
        if (value !== undefined) $set[`seo.${key}`] = value;
      }
    }

    if (Object.keys($set).length === 0) return page;

    return this.applyPageUpdateService.execute(page._id, { $set });
  }
}
