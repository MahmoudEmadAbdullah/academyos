import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

const MAX_NAME_LENGTH = 60;

@Injectable()
export class RenamePlatformThemeService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  async execute(
    platformId: string,
    platformThemeId: string,
    name: string,
  ): Promise<PlatformThemeDocument> {
    const trimmed = name.trim();
    if (!trimmed) throw new BadRequestException('الاسم مطلوب');
    if (trimmed.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(`الاسم أطول من ${MAX_NAME_LENGTH} حرفًا`);
    }

    const platformTheme = await this.model.findOneAndUpdate(
      {
        _id: new Types.ObjectId(platformThemeId),
        platform: new Types.ObjectId(platformId),
        deleted: false,
      },
      { $set: { name: trimmed } },
      { new: true },
    );

    if (!platformTheme) throw new NotFoundException('النسخة غير موجودة');

    return platformTheme;
  }
}
