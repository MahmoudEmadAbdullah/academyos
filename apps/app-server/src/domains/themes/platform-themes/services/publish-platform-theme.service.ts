import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class PublishPlatformThemeService {
  private readonly logger = new Logger(PublishPlatformThemeService.name);

  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  async execute(platformId: string, platformThemeId: string): Promise<PlatformThemeDocument> {
    const platform = new Types.ObjectId(platformId);

    const target = await this.model.findOne({
      _id: new Types.ObjectId(platformThemeId),
      platform,
      deleted: false,
    });

    if (!target) throw new NotFoundException('النسخة غير موجودة');
    if (target.isActive) throw new BadRequestException('هذه النسخة منشورة بالفعل');

    await this.model.updateMany(
      { platform, isActive: true, deleted: false },
      { $set: { isActive: false } },
    );

    target.isActive = true;
    target.lastPublishedAt = new Date();
    await target.save();

    this.logger.log(`theme published · platform=${platformId} name=${target.name}`);

    return target;
  }
}
