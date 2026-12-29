import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { FindPageByKeyService } from './find-page-by-key.service';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class EnsurePageDraftService {
  constructor(
    @InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>,
    private readonly findPageByKeyService: FindPageByKeyService,
  ) {}

  async execute(platformThemeId: Types.ObjectId | string, key: string): Promise<ThemePageDocument> {
    const existing = await this.findPageByKeyService.find(platformThemeId, key, ThemePageState.DRAFT);
    if (existing) return existing;

    const published = await this.findPageByKeyService.find(platformThemeId, key, ThemePageState.PUBLISHED);
    if (!published) throw new NotFoundException('الصفحة غير موجودة');

    const source = published.toObject();

    return this.pageModel.create({
      platformTheme: source.platformTheme,
      key: source.key,
      title: source.title,
      slug: source.slug,
      kind: source.kind,
      allowAdd: source.allowAdd,
      allowRemove: source.allowRemove,
      allowReorder: source.allowReorder,
      state: ThemePageState.DRAFT,
      sections: source.sections,
      seo: source.seo,
      isSystem: source.isSystem,
    });
  }
}
