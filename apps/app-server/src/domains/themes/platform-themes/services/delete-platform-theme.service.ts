import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RemovePlatformThemePagesService } from '../../theme-pages/services';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class DeletePlatformThemeService {
  private readonly logger = new Logger(DeletePlatformThemeService.name);

  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly removePlatformThemePagesService: RemovePlatformThemePagesService,
  ) {}

  async execute(platformId: string, platformThemeId: string): Promise<boolean> {
    const platformTheme = await this.model.findOne({
      _id: new Types.ObjectId(platformThemeId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!platformTheme) throw new NotFoundException('النسخة غير موجودة');
    if (platformTheme.isActive) {
      throw new BadRequestException('مينفعش تحذف النسخة المنشورة — انشر غيرها الأول');
    }

    platformTheme.deleted = true;
    await platformTheme.save();
    await this.removePlatformThemePagesService.execute(platformTheme._id as Types.ObjectId);

    this.logger.log(`theme copy deleted · platform=${platformId} name=${platformTheme.name}`);

    return true;
  }
}
