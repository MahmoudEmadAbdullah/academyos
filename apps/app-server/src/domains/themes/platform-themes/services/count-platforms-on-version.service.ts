import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class CountPlatformsOnVersionService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  byVersion(versionId: string): Promise<number> {
    return this.model.countDocuments({
      themeVersion: new Types.ObjectId(versionId),
      isActive: true,
      deleted: false,
    });
  }

  byTheme(themeId: string): Promise<number> {
    return this.model.countDocuments({
      theme: new Types.ObjectId(themeId),
      isActive: true,
      deleted: false,
    });
  }
}
