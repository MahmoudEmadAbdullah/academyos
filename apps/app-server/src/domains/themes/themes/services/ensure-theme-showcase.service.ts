import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { THEME_SHOWCASE_DEFAULTS } from 'src/shared/constants';
import { Theme, ThemeDocument } from '../schemas/theme.schema';

@Injectable()
export class EnsureThemeShowcaseService {
  private readonly logger = new Logger(EnsureThemeShowcaseService.name);

  constructor(@InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>) {}

  async execute(): Promise<void> {
    for (const [key, showcase] of Object.entries(THEME_SHOWCASE_DEFAULTS)) {
      const theme = await this.themeModel.findOne({ key, deleted: false, showcaseFilledAt: { $exists: false } }).select('nameEn descriptionEn tags').lean();
      if (!theme) continue;

      await this.themeModel.updateOne(
        { _id: theme._id, showcaseFilledAt: { $exists: false } },
        {
          $set: {
            showcaseFilledAt: new Date(),
            ...(theme.nameEn ? {} : { nameEn: showcase.nameEn }),
            ...(theme.descriptionEn ? {} : { descriptionEn: showcase.descriptionEn }),
            ...(theme.tags ? {} : { tags: showcase.tags }),
          },
        },
      );
      this.logger.log(`🎨 بيانات عرض القالب «${key}» اتملت`);
    }
  }
}
