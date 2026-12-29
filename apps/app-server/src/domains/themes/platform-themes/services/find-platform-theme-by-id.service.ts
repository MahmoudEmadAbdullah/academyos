import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class FindPlatformThemeByIdService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  execute(platformId: string, id: string): Promise<PlatformThemeDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);

    return this.model.findOne({
      _id: new Types.ObjectId(id),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });
  }
}
