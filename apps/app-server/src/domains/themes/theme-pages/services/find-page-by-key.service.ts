import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class FindPageByKeyService {
  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  find(
    platformThemeId: Types.ObjectId | string,
    key: string,
    state: ThemePageState,
  ): Promise<ThemePageDocument | null> {
    return this.pageModel
      .findOne({
        platformTheme: new Types.ObjectId(String(platformThemeId)),
        key: key.toLowerCase(),
        state,
        deleted: false,
      })
      .exec();
  }

  async findOrFail(
    platformThemeId: Types.ObjectId | string,
    key: string,
    state: ThemePageState,
  ): Promise<ThemePageDocument> {
    const page = await this.find(platformThemeId, key, state);
    if (!page) throw new NotFoundException('الصفحة غير موجودة');
    return page;
  }
}
