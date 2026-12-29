import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from '../schemas/platform.schema';
import { CenterFeature } from '@academyos/enums';

@Injectable()
export class SetCenterFeatureService {
  constructor(@InjectModel(Platform.name) private readonly model: Model<PlatformDocument>) {}

  async execute(platformId: string, feature: CenterFeature, enabled: boolean): Promise<string[]> {
    const row = await this.model
      .findByIdAndUpdate(new Types.ObjectId(platformId), enabled ? { $pull: { disabledFeatures: feature } } : { $addToSet: { disabledFeatures: feature } }, { new: true })
      .select('disabledFeatures')
      .lean();
    return row?.disabledFeatures ?? [];
  }
}
