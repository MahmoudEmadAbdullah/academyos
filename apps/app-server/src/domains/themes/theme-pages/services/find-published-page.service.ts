import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageKind, ThemePageState } from '@academyos/enums';

@Injectable()
export class FindPublishedPageService {
  constructor(
    @InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>,
  ) {}

  bySlug(platformThemeId: Types.ObjectId | string, slug: string): Promise<ThemePageDocument | null> {
    return this.pageModel
      .findOne({
        platformTheme: new Types.ObjectId(String(platformThemeId)),
        slug: slug.toLowerCase(),
        state: ThemePageState.PUBLISHED,
        kind: { $ne: ThemePageKind.GROUP },
        deleted: false,
      })
      .exec();
  }

  byKey(platformThemeId: Types.ObjectId | string, key: string): Promise<ThemePageDocument | null> {
    return this.pageModel
      .findOne({
        platformTheme: new Types.ObjectId(String(platformThemeId)),
        key,
        state: ThemePageState.PUBLISHED,
        deleted: false,
      })
      .exec();
  }
}
