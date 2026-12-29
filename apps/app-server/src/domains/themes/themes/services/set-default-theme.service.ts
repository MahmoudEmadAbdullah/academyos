import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { FindThemeByIdService } from './find-theme-by-id.service';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class SetDefaultThemeService {
  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
  ) {}

  async execute(themeId: string): Promise<ThemeDocument> {
    const theme = await this.findThemeByIdService.execute(themeId);

    if (theme.status !== ThemeStatus.PUBLISHED || !theme.latestVersion) {
      throw new BadRequestException('يجب أن يكون القالب الافتراضي منشورًا وله نسخة');
    }

    if (theme.hidden) throw new BadRequestException('أظهر القالب في المعرض قبل تعيينه افتراضيًّا');

    await this.themeModel.updateMany(
      { isDefault: true, _id: { $ne: theme._id as Types.ObjectId } },
      { $set: { isDefault: false } },
    );

    theme.isDefault = true;
    await theme.save();
    return theme;
  }
}
