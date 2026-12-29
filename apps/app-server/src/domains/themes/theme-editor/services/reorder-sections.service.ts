import { BadRequestException, Injectable } from '@nestjs/common';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { ApplyPageUpdateService, plainSection } from './apply-page-update.service';
import { FindEditablePageService } from './find-editable-page.service';

@Injectable()
export class ReorderSectionsService {
  constructor(
    private readonly findEditablePageService: FindEditablePageService,
    private readonly applyPageUpdateService: ApplyPageUpdateService,
  ) {}

  async execute(platformId: string, pageKey: string, orderedIds: string[]): Promise<ThemePageDocument> {
    const { page } = await this.findEditablePageService.execute(platformId, pageKey);
    if (page.allowReorder === false) throw new BadRequestException(`ترتيب «${page.title}» ثابت`);

    const current = new Map(page.sections.map((section) => [section.id, section]));

    if (orderedIds.length !== current.size || orderedIds.some((id) => !current.has(id))) {
      throw new BadRequestException('يجب أن تتضمّن قائمة الترتيب جميع أقسام الصفحة مرّة واحدة');
    }

    const sections = orderedIds.map((id) => plainSection(current.get(id)!));

    return this.applyPageUpdateService.execute(page._id, { $set: { sections } });
  }
}
