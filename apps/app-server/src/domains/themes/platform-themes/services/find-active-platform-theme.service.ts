import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class FindActivePlatformThemeService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  execute(platformId: string | Types.ObjectId): Promise<PlatformThemeDocument | null> {
    return this.model
      .findOne({
        platform: new Types.ObjectId(String(platformId)),
        isActive: true,
        deleted: false,
      })
      .exec();
  }
}
