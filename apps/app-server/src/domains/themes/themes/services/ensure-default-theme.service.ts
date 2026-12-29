import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeVersion, ThemeVersionDocument } from '../schemas/theme-version.schema';
import { ACADEMY_V1 } from '../seeds/academy-v1.seed';
import { ThemeStatus } from '@academyos/enums';

const LEGACY_PREVIEWS = ['/themes/academy-classic.svg'];

@Injectable()
export class EnsureDefaultThemeService {
  private readonly logger = new Logger(EnsureDefaultThemeService.name);

  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    @InjectModel(ThemeVersion.name) private readonly versionModel: Model<ThemeVersionDocument>,
  ) {}

  async execute(): Promise<void> {
    const existing = await this.themeModel.findOne({ key: ACADEMY_V1.key, deleted: false });

    if (existing) {
      const stale = !existing.previewImage || LEGACY_PREVIEWS.includes(existing.previewImage);
      if (stale && ACADEMY_V1.previewImage && existing.previewImage !== ACADEMY_V1.previewImage) {
        existing.previewImage = ACADEMY_V1.previewImage;
        await existing.save();
        this.logger.log(`🖼️  preview image set for "${ACADEMY_V1.key}"`);
      }
      return;
    }

    const theme = await this.themeModel.create({
      key: ACADEMY_V1.key,
      name: ACADEMY_V1.name,
      description: ACADEMY_V1.description,
      previewImage: ACADEMY_V1.previewImage,
      status: ThemeStatus.PUBLISHED,
      isDefault: true,
    });

    const version = await this.versionModel.create({
      theme: theme._id,
      version: 1,
      layoutKey: ACADEMY_V1.layoutKey,
      layoutVersion: ACADEMY_V1.layoutVersion,
      designTokens: ACADEMY_V1.designTokens,
      settingsSchema: ACADEMY_V1.settingsSchema,
      defaultSettings: ACADEMY_V1.defaultSettings,
      widgetCatalog: ACADEMY_V1.widgetCatalog,
      pages: ACADEMY_V1.pages,
      status: ThemeStatus.PUBLISHED,
      publishedAt: new Date(),
    });

    theme.latestVersion = version._id as never;
    await theme.save();

    this.logger.log(`✅ default theme "${ACADEMY_V1.key}" v1 created`);
  }
}
