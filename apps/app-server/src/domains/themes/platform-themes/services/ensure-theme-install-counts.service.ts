import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from '../../themes/schemas/theme.schema';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class EnsureThemeInstallCountsService {
  private readonly logger = new Logger(EnsureThemeInstallCountsService.name);

  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    @InjectModel(PlatformTheme.name) private readonly platformThemeModel: Model<PlatformThemeDocument>,
  ) {}

  async execute(): Promise<void> {
    const pending = await this.themeModel.find({ installsCount: { $exists: false } }).select('_id key').lean();
    for (const theme of pending) {
      const installs = await this.platformThemeModel.countDocuments({ theme: theme._id, adminPreview: { $ne: true } });
      await this.themeModel.updateOne({ _id: theme._id, installsCount: { $exists: false } }, { $set: { installsCount: installs } });
      this.logger.log(`✅ theme installs counted · ${theme.key} = ${installs}`);
    }
  }
}
