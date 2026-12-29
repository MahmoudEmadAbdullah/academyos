import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeVersionDocument } from '../schemas/theme-version.schema';
import { FindThemeVersionByIdService } from './find-theme-version-by-id.service';
import { ThemeStatus } from '@academyos/enums';

export interface PublishedVersion {
  theme: ThemeDocument;
  version: ThemeVersionDocument;
}

@Injectable()
export class PublishThemeVersionService {
  private readonly logger = new Logger(PublishThemeVersionService.name);

  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
  ) {}

  async execute(versionId: string): Promise<PublishedVersion> {
    const version = await this.findThemeVersionByIdService.execute(versionId);

    if (version.status === ThemeStatus.PUBLISHED) {
      throw new BadRequestException('النسخة منشورة بالفعل');
    }
    if (version.status === ThemeStatus.ARCHIVED) {
      throw new BadRequestException('النسخة مؤرشفة — اعمل نسخة جديدة');
    }

    const theme = await this.themeModel.findById(version.theme);
    if (!theme || theme.deleted) throw new BadRequestException('القالب غير موجود');

    version.status = ThemeStatus.PUBLISHED;
    version.publishedAt = new Date();
    await version.save();

    const current = theme.latestVersion
      ? await this.findThemeVersionByIdService.execute(String(theme.latestVersion)).catch(() => null)
      : null;

    if (!current || current.version < version.version) {
      theme.latestVersion = version._id as never;
    }

    if (theme.status === ThemeStatus.DRAFT) theme.status = ThemeStatus.PUBLISHED;
    await theme.save();

    this.logger.log(`theme version published · ${theme.key} v${version.version}`);

    return { theme, version };
  }
}
