import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class DiscardPageDraftsService {
  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  async execute(platformThemeId: Types.ObjectId | string): Promise<number> {
    const result = await this.pageModel.updateMany(
      {
        platformTheme: new Types.ObjectId(String(platformThemeId)),
        state: ThemePageState.DRAFT,
        deleted: false,
      },
      { $set: { deleted: true } },
    );
    return result.modifiedCount;
  }
}
