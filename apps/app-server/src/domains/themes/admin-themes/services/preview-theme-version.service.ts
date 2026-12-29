import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../../platform-themes/schemas/platform-theme.schema';
import { CreatePagesFromVersionService, RemovePlatformThemePagesService } from '../../theme-pages/services';
import { FindThemeByIdService, FindThemeVersionByIdService } from '../../themes/services';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class PreviewThemeVersionService {
  private readonly logger = new Logger(PreviewThemeVersionService.name);

  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly createPagesFromVersionService: CreatePagesFromVersionService,
    private readonly removePlatformThemePagesService: RemovePlatformThemePagesService,
  ) {}

  async execute(input: { version: string; platform: string }): Promise<PlatformThemeDocument> {
    const version = await this.findThemeVersionByIdService.execute(input.version);
    if (version.status === ThemeStatus.ARCHIVED) throw new BadRequestException('النسخة مؤرشفة — لا تُعاين');

    const theme = await this.findThemeByIdService.execute(String(version.theme));
    const platform = new Types.ObjectId(input.platform);

    const existing = await this.model.findOne({ platform, themeVersion: version._id, adminPreview: true, deleted: false });
    if (existing) return existing;

    const stale = await this.model.find({ platform, theme: theme._id, adminPreview: true, isActive: false, deleted: false }).select('_id');
    for (const copy of stale) {
      await this.model.updateOne({ _id: copy._id }, { $set: { deleted: true } });
      await this.removePlatformThemePagesService.execute(copy._id as Types.ObjectId);
    }

    const platformTheme = await this.model.create({
      platform,
      theme: theme._id,
      themeVersion: version._id,
      name: `معاينة — ${theme.name} ${version.semver}`,
      layoutKey: version.layoutKey,
      layoutVersion: version.layoutVersion,
      designTokens: version.designTokens,
      settings: version.defaultSettings,
      isActive: false,
      lastPublishedAt: null,
      adminPreview: true,
    });

    await this.createPagesFromVersionService.execute(platformTheme._id as Types.ObjectId, version);
    this.logger.log(`admin preview copy · platform=${input.platform} theme=${theme.key} ${version.semver}`);

    return platformTheme;
  }
}
