import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isLockedSection } from 'src/shared/constants';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

@Injectable()
export class RemoveSectionService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(platformId: string, pageKey: string, sectionId: string): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);
    if (page.allowRemove === false) throw new BadRequestException(`لا يمكن حذف أقسام من «${page.title}»`);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');
    if (isLockedSection(page.key, section.widget)) throw new BadRequestException('هذا القسم أساسي في الصفحة ولا يمكن حذفه');

    return this.applyPageUpdateService.execute(page._id, { $pull: { sections: { id: sectionId } } });
  }
}
