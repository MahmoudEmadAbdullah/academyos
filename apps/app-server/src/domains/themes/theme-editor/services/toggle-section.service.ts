import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isLockedSection } from 'src/shared/constants';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

@Injectable()
export class ToggleSectionService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    visible: boolean,
  ): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');
    if (!visible && isLockedSection(page.key, section.widget)) throw new BadRequestException('هذا القسم أساسي في الصفحة ولا يمكن إخفاؤه');

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].visible': visible } },
      [{ 'section.id': sectionId }],
    );
  }
}
