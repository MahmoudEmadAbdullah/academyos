import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CountThemeInstallService, FindThemeByIdService, FindThemeVersionByIdService } from '../../themes/services';
import { CreatePagesFromVersionService } from '../../theme-pages/services';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';
import { ThemeStatus } from '@academyos/enums';

export interface ActivateThemeInput {
  platform: string;
  theme: string;
  themeVersion?: string;
  name?: string;
}

export const MAX_INSTALLS_PER_PLATFORM = 20;

@Injectable()
export class ActivateThemeService {
  private readonly logger = new Logger(ActivateThemeService.name);

  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly createPagesFromVersionService: CreatePagesFromVersionService,
    private readonly countThemeInstallService: CountThemeInstallService,
  ) {}

  async execute(input: ActivateThemeInput): Promise<PlatformThemeDocument> {
    const theme = await this.findThemeByIdService.execute(input.theme);

    if (theme.status !== ThemeStatus.PUBLISHED || theme.hidden) {
      throw new BadRequestException('هذا القالب غير متاح');
    }

    const versionId = input.themeVersion ?? (theme.latestVersion ? String(theme.latestVersion) : null);
    if (!versionId) throw new BadRequestException('هذا القالب ليس له نسخة منشورة');

    const version = await this.findThemeVersionByIdService.execute(versionId);
    if (String(version.theme) !== String(theme._id)) {
      throw new BadRequestException('النسخة لا تنتمي لهذا القالب');
    }
    if (version.status !== ThemeStatus.PUBLISHED) {
      throw new BadRequestException('هذه النسخة غير منشورة');
    }

    const platform = new Types.ObjectId(input.platform);

    const installed = await this.model.countDocuments({ platform, deleted: false });
    if (installed >= MAX_INSTALLS_PER_PLATFORM) {
      throw new BadRequestException(
        `بلغت الحدّ الأقصى (${MAX_INSTALLS_PER_PLATFORM} نسخة) — احذف نسخة قديمة أولًا`,
      );
    }

    const hasLive = await this.model.exists({ platform, isActive: true, deleted: false });

    const platformTheme = await this.model.create({
      platform,
      theme: theme._id,
      themeVersion: version._id,
      name: input.name?.trim() || theme.name,
      layoutKey: version.layoutKey,
      layoutVersion: version.layoutVersion,
      designTokens: version.designTokens,
      settings: version.defaultSettings,
      isActive: !hasLive,
      lastPublishedAt: hasLive ? null : new Date(),
    });

    await this.createPagesFromVersionService.execute(platformTheme._id as Types.ObjectId, version);
    await this.countThemeInstallService.execute(theme._id as Types.ObjectId);

    this.logger.log(
      `theme installed · platform=${input.platform} theme=${theme.key} ${version.semver}` +
        (hasLive ? '' : ' · published (first)'),
    );

    return platformTheme;
  }
}
