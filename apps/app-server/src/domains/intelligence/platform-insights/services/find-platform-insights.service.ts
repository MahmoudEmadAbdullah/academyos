import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformInsight, PlatformInsightDocument } from '../schemas/platform-insight.schema';

@Injectable()
export class FindPlatformInsightsService {
  constructor(@InjectModel(PlatformInsight.name) private readonly model: Model<PlatformInsightDocument>) {}

  execute(platformId: string, limit = 8): Promise<PlatformInsightDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId) })
      .sort({ createdAt: -1 })
      .limit(Math.min(Math.max(limit, 1), 24));
  }

  latest(platformId: string): Promise<PlatformInsightDocument | null> {
    return this.model.findOne({ platform: new Types.ObjectId(platformId) }).sort({ createdAt: -1 });
  }
}
