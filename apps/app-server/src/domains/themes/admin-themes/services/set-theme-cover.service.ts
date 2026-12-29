import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { type SupportedLocale, themeCoverDirectory } from 'src/shared/constants';
import { Theme, ThemeDocument } from '../../themes/schemas/theme.schema';
import { FindThemeByIdService } from '../../themes/services';
import { CdnVisibility } from '@academyos/enums';

@Injectable()
export class SetThemeCoverService {
  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
  ) {}

  async execute(themeId: string, key: string | null, locale: SupportedLocale = 'ar'): Promise<{ theme: ThemeDocument; previous: string | null }> {
    const theme = await this.findThemeByIdService.execute(themeId);

    if (key !== null) {
      const folder = `${CdnVisibility.PUBLIC}/${themeCoverDirectory(String(theme._id))}/`;
      if (!key.startsWith(folder) || key.slice(folder.length).includes('/')) {
        throw new BadRequestException('ملف الغلاف لا يخصّ هذا القالب');
      }
    }

    const field = locale === 'en' ? 'coverEn' : 'cover';
    const previous = theme[field] ?? null;
    theme[field] = key;
    await theme.save();
    return { theme, previous: previous !== key ? previous : null };
  }
}
