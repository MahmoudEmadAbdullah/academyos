import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class HasDraftPagesService {
  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  async execute(platformThemeId: Types.ObjectId | string): Promise<boolean> {
    const count = await this.pageModel.countDocuments({
      platformTheme: new Types.ObjectId(String(platformThemeId)),
      state: ThemePageState.DRAFT,
      deleted: false,
    });
    return count > 0;
  }
}
