import { Injectable, NotFoundException } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';
import { ValidateWidgetSettingsService } from './validate-widget-settings.service';

@Injectable()
export class UpdateSectionService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
    private readonly validateWidgetSettingsService: ValidateWidgetSettingsService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    settings: Record<string, unknown>,
  ): Promise<ThemePageDocument> {
    const { page, version } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');

    const validated = this.validateWidgetSettingsService.section(version, section.widget, settings);

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].settings': validated } },
      [{ 'section.id': sectionId }],
    );
  }
}
