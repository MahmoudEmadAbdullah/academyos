import { BadRequestException, Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { MAX_BLOCKS_PER_SECTION, MAX_SECTIONS_PER_PAGE, isLockedSection, isTemplateOnlyWidget, zoneOfPage } from 'src/shared/constants';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { SectionInput } from '../dto/editor.dto';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';
import { ValidateWidgetSettingsService } from './validate-widget-settings.service';
import { WidgetZone } from '@academyos/enums';

const ZONE_NAMES: Record<WidgetZone, string> = {
  [WidgetZone.HEADER]: 'الهيدر',
  [WidgetZone.MAIN]: 'محتوى الصفحة',
  [WidgetZone.FOOTER]: 'الفوتر',
};

@Injectable()
export class AddSectionService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly validateWidgetSettingsService: ValidateWidgetSettingsService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(platformId: string, pageKey: string, input: SectionInput): Promise<ThemePageDocument> {
    const { page, version } = await this.findEditablePageService.execute(platformId, pageKey);
    if (page.allowAdd === false) throw new BadRequestException(`لا يمكن إضافة أقسام إلى «${page.title}»`);

    if (page.sections.length >= MAX_SECTIONS_PER_PAGE) {
      throw new BadRequestException(`الحدّ الأقصى ${MAX_SECTIONS_PER_PAGE} قسم في الصفحة`);
    }

    const widget = version.widgetCatalog.find((item) => item.key === input.widget);
    if (!widget) throw new BadRequestException(`القالب لا يدعم widget اسمه "${input.widget}"`);

    const zone = zoneOfPage(page.key);
    if (!(widget.zones?.length ? widget.zones : [WidgetZone.MAIN]).includes(zone)) {
      throw new BadRequestException(`لا يمكن وضع "${widget.name}" في ${ZONE_NAMES[zone]}`);
    }

    if (isTemplateOnlyWidget(input.widget) && !isLockedSection(page.key, input.widget)) {
      throw new BadRequestException(`لا يمكن وضع "${widget.name}" في هذه الصفحة`);
    }

    if (widget.maxInstances) {
      const used = page.sections.filter((section) => section.widget === input.widget).length;
      if (used >= widget.maxInstances) {
        throw new BadRequestException(`"${widget.name}" مسموح بيه ${widget.maxInstances} مرة في الصفحة`);
      }
    }

    const blocks = input.blocks ?? [];
    if (blocks.length > MAX_BLOCKS_PER_SECTION) {
      throw new BadRequestException(`الحدّ الأقصى ${MAX_BLOCKS_PER_SECTION} عنصر في القسم`);
    }

    const section = {
      id: `sec_${ulid()}`,
      widget: input.widget,
      visible: true,
      settings: input.settings
        ? this.validateWidgetSettingsService.section(version, input.widget, input.settings)
        : this.validateWidgetSettingsService.skeletonSection(version, input.widget),
      blocks: blocks.map((block) => ({
        id: `blk_${ulid()}`,
        type: block.type,
        settings: block.settings
          ? this.validateWidgetSettingsService.block(version, input.widget, block.type, block.settings)
          : this.validateWidgetSettingsService.skeletonBlock(version, input.widget, block.type),
      })),
    };

    const position = Math.min(Math.max(input.position ?? page.sections.length, 0), page.sections.length);

    return this.applyPageUpdateService.execute(page._id, {
      $push: { sections: { $each: [section], $position: position } },
    });
  }
}
