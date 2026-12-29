import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class ListPlatformThemesService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  execute(platformId: string): Promise<PlatformThemeDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .populate([
        {
          path: 'theme',
          select: 'key name nameEn cover coverEn previewImage preview latestVersion',
          populate: { path: 'latestVersion', select: 'version semver' },
        },
        { path: 'themeVersion', select: 'version semver layoutKey layoutVersion' },
      ])
      .sort({ isActive: -1, createdAt: -1 })
      .exec();
  }
}
