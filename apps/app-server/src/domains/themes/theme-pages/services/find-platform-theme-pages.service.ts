import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class FindPlatformThemePagesService {
  constructor(
    @InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>,
  ) {}

  execute(
    platformThemeId: Types.ObjectId | string,
    state: ThemePageState = ThemePageState.PUBLISHED,
  ): Promise<ThemePageDocument[]> {
    return this.pageModel
      .find({ platformTheme: new Types.ObjectId(String(platformThemeId)), state, deleted: false })
      .sort({ createdAt: 1 })
      .exec();
  }
}
