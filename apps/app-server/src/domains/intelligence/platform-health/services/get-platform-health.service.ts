import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformHealth, PlatformHealthDocument } from '../schemas/platform-health.schema';
import { PlatformMetrics, PlatformMetricsDocument } from '../schemas/platform-metrics.schema';
import { RunPlatformClassificationService } from './run-platform-classification.service';

const STALE_MS = 10 * 60 * 1000;

export interface PlatformHealthView {
  health: PlatformHealthDocument;
  metrics: PlatformMetricsDocument | null;
}

@Injectable()
export class GetPlatformHealthService {
  constructor(
    @InjectModel(PlatformHealth.name) private readonly healthModel: Model<PlatformHealthDocument>,
    @InjectModel(PlatformMetrics.name) private readonly metricsModel: Model<PlatformMetricsDocument>,
    private readonly runPlatformClassificationService: RunPlatformClassificationService,
  ) {}

  async execute(platformId: string): Promise<PlatformHealthView | null> {
    const platform = new Types.ObjectId(platformId);

    let health = await this.healthModel.findOne({ platform });
    if (!health || Date.now() - health.evaluatedAt.getTime() > STALE_MS) {
      await this.runPlatformClassificationService.execute({ platformId });
      health = await this.healthModel.findOne({ platform });
    }
    if (!health) return null;

    return { health, metrics: await this.metricsModel.findOne({ platform }) };
  }
}
