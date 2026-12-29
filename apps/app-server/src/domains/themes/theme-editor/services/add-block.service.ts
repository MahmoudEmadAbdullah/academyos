import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ulid } from 'ulid';
import { MAX_BLOCKS_PER_SECTION } from 'src/shared/constants';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService, plainBlock } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';
import { ValidateWidgetSettingsService } from './validate-widget-settings.service';

@Injectable()
export class AddBlockService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly validateWidgetSettingsService: ValidateWidgetSettingsService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    input: { type: string; settings?: Record<string, unknown>; position?: number },
  ): Promise<ThemePageDocument> {
    const { page, version } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');

    if (section.blocks.length >= MAX_BLOCKS_PER_SECTION) {
      throw new BadRequestException(`الحدّ الأقصى ${MAX_BLOCKS_PER_SECTION} عنصر في القسم`);
    }

    const block = {
      id: `blk_${ulid()}`,
      type: input.type,
      settings: input.settings
        ? this.validateWidgetSettingsService.block(version, section.widget, input.type, input.settings)
        : this.validateWidgetSettingsService.skeletonBlock(version, section.widget, input.type),
    };

    const position = Math.min(Math.max(input.position ?? section.blocks.length, 0), section.blocks.length);
    const blocks = section.blocks.map(plainBlock);
    blocks.splice(position, 0, block);

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].blocks': blocks } },
      [{ 'section.id': sectionId }],
    );
  }
}
