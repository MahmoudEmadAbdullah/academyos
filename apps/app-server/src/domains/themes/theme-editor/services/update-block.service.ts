import { Injectable, NotFoundException } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';
import { ValidateWidgetSettingsService } from './validate-widget-settings.service';

@Injectable()
export class UpdateBlockService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly validateWidgetSettingsService: ValidateWidgetSettingsService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    blockId: string,
    settings: Record<string, unknown>,
  ): Promise<ThemePageDocument> {
    const { page, version } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');

    const block = section.blocks.find((item) => item.id === blockId);
    if (!block) throw new NotFoundException('البلوك غير موجود');

    const validated = this.validateWidgetSettingsService.block(version, section.widget, block.type, settings);

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].blocks.$[block].settings': validated } },
      [{ 'section.id': sectionId }, { 'block.id': blockId }],
    );
  }
}
