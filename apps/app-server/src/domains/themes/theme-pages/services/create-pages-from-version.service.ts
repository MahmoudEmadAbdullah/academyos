import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class CreatePagesFromVersionService {
  constructor(
    @InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>,
  ) {}

  async execute(
    platformThemeId: Types.ObjectId,
    version: ThemeVersionDocument,
  ): Promise<ThemePageDocument[]> {
    const pages = version.pages.map((page) => ({
      platformTheme: platformThemeId,
      key: page.key,
      title: page.title,
      slug: page.slug,
      kind: page.kind,
      allowAdd: page.allowAdd,
      allowRemove: page.allowRemove,
      allowReorder: page.allowReorder,
      state: ThemePageState.PUBLISHED,
      isSystem: true,
      sections: (page.sections ?? []).map((section) => this.toSection(section)),
    }));

    if (!pages.length) return [];
    return this.pageModel.insertMany(pages);
  }

  private toSection(raw: Record<string, unknown>) {
    const blocks = (raw.blocks as Record<string, unknown>[] | undefined) ?? [];

    return {
      id: `sec_${ulid()}`,
      widget: String(raw.widget),
      visible: raw.visible !== false,
      settings: (raw.settings as Record<string, unknown>) ?? {},
      blocks: blocks.map((block) => ({
        id: `blk_${ulid()}`,
        type: String(block.type),
        settings: (block.settings as Record<string, unknown>) ?? {},
      })),
    };
  }
}
