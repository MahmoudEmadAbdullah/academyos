import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemePage, ThemePageDocument } from '../schemas/theme-page.schema';
import { ThemePageState } from '@academyos/enums';

@Injectable()
export class PublishPageDraftsService {
  constructor(@InjectModel(ThemePage.name) private readonly pageModel: Model<ThemePageDocument>) {}

  async execute(platformThemeId: Types.ObjectId | string): Promise<number> {
    const platformTheme = new Types.ObjectId(String(platformThemeId));

    const drafts = await this.pageModel.find({
      platformTheme,
      state: ThemePageState.DRAFT,
      deleted: false,
    });

    for (const draft of drafts) {
      const published = await this.pageModel.findOne({
        platformTheme,
        key: draft.key,
        state: ThemePageState.PUBLISHED,
        deleted: false,
      });

      if (!published) {
        draft.state = ThemePageState.PUBLISHED;
        await draft.save();
        continue;
      }

      published.title = draft.title;
      published.slug = draft.slug;
      published.sections = draft.sections;
      published.seo = draft.seo;
      await published.save();

      draft.deleted = true;
      await draft.save();
    }

    return drafts.length;
  }
}
