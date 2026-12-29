import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, UpdateQuery } from 'mongoose';
import { PageBlock, PageSection, ThemePage, ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';

@Injectable()
export class ApplyPageUpdateService {
  constructor(
    @InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>,
  ) {}

  async execute(
    pageId: unknown,
    update: UpdateQuery<ThemePageDocument>,
    arrayFilters?: Record<string, unknown>[],
  ): Promise<ThemePageDocument> {
    const page = await this.pageModel.findByIdAndUpdate(pageId, update, {
      new: true,
      ...(arrayFilters?.length ? { arrayFilters } : {}),
    });

    if (!page) throw new NotFoundException('الصفحة غير موجودة');

    return page;
  }
}

export function plainBlock(block: PageBlock): PageBlock {
  return { id: block.id, type: block.type, settings: block.settings };
}

export function plainSection(section: PageSection): PageSection {
  return {
    id: section.id,
    widget: section.widget,
    visible: section.visible,
    settings: section.settings,
    blocks: section.blocks.map(plainBlock),
  };
}
