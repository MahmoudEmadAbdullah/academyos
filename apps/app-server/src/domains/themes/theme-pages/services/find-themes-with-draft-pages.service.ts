import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class FindThemesWithDraftPagesService {
  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  async execute(platformThemeIds: (Types.ObjectId | string)[]): Promise<Set<string>> {
    if (!platformThemeIds.length) return new Set();
    const ids = await this.pageModel.distinct('platformTheme', {
      platformTheme: { $in: platformThemeIds.map((id) => new Types.ObjectId(String(id))) },
      state: ThemePageState.DRAFT,
      deleted: false,
    });
    return new Set(ids.map(String));
  }
}
