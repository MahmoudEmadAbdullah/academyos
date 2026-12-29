import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeVersion, ThemeVersionDocument } from '../schemas/theme-version.schema';
import { ThemeStatus } from '@academyos/enums';

export interface DefaultThemeVersion {
  theme: ThemeDocument;
  version: ThemeVersionDocument;
}

@Injectable()
export class FindDefaultThemeVersionService {
  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    @InjectModel(ThemeVersion.name) private readonly versionModel: Model<ThemeVersionDocument>,
  ) {}

  async execute(): Promise<DefaultThemeVersion> {
    const theme = await this.themeModel.findOne({
      isDefault: true,
      status: ThemeStatus.PUBLISHED,
      deleted: false,
    });
    if (!theme?.latestVersion) throw new NotFoundException('لا يوجد قالب افتراضي منشور');

    const version = await this.versionModel.findById(theme.latestVersion);
    if (!version) throw new NotFoundException('نسخة القالب الافتراضي غير موجودة');

    return { theme, version };
  }
}
