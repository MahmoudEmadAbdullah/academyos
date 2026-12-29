import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService, plainBlock } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

@Injectable()
export class ReorderBlocksService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(
    platformId: string,
    pageKey: string,
    sectionId: string,
    orderedIds: string[],
  ): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);

    const section = page.sections.find((item) => item.id === sectionId);
    if (!section) throw new NotFoundException('القسم غير موجود');

    const current = new Map(section.blocks.map((block) => [block.id, block]));

    if (orderedIds.length !== current.size || orderedIds.some((id) => !current.has(id))) {
      throw new BadRequestException('يجب أن تتضمّن قائمة الترتيب جميع عناصر القسم مرّة واحدة');
    }

    const blocks = orderedIds.map((id) => plainBlock(current.get(id)!));

    return this.applyPageUpdateService.execute(
      page._id,
      { $set: { 'sections.$[section].blocks': blocks } },
      [{ 'section.id': sectionId }],
    );
  }
}
