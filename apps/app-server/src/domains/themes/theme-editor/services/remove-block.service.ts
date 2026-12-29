import { Injectable, NotFoundException } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService, plainBlock } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

@Injectable()
export class RemoveBlockService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    blockId: string,
  ): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');

    if (!section.blocks.some((item) => item.id === blockId)) {
      throw new NotFoundException('البلوك غير موجود');
    }

    const blocks = section.blocks.filter((item) => item.id !== blockId).map(plainBlock);

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].blocks': blocks } },
      [{ 'section.id': sectionId }],
    );
  }
}
