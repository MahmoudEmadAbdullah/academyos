import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { INSIGHT_STAGES, WEEKLY_INSIGHT_MIN_GAP_MS } from 'src/shared/constants';
import { PlatformHealth, PlatformHealthDocument } from '../../platform-health/schemas/platform-health.schema';
import { PlatformInsight, PlatformInsightDocument } from '../schemas/platform-insight.schema';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { GeneratePlatformInsightService } from './generate-platform-insight.service';
import { InsightSource } from '@academyos/enums';

export interface WeeklyInsightsRun {
  generated: number;
  skipped: number;
  failed: number;
}

@Injectable()
export class RunWeeklyInsightsService {
  private readonly logger = new Logger(RunWeeklyInsightsService.name);

  constructor(
    @InjectModel(PlatformHealth.name) private readonly healthModel: Model<PlatformHealthDocument>,
    @InjectModel(PlatformInsight.name) private readonly insightModel: Model<PlatformInsightDocument>,
    private readonly generatePlatformInsightService: GeneratePlatformInsightService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
  ) {}

  async execute(): Promise<WeeklyInsightsRun> {
    const run: WeeklyInsightsRun = { generated: 0, skipped: 0, failed: 0 };
    const since = new Date(Date.now() - WEEKLY_INSIGHT_MIN_GAP_MS);

    const cursor = this.healthModel
      .find({ stage: { $in: [...INSIGHT_STAGES] } })
      .select('platform')
      .lean()
      .cursor();

    for await (const row of cursor) {
      try {
        const recent = await this.insightModel.exists({
          platform: row.platform,
          source: InsightSource.WEEKLY,
          createdAt: { $gte: since },
        });
        if (recent) {
          run.skipped++;
          continue;
        }

        const platform = { _id: row.platform, createdAt: row.platform.getTimestamp() };
        const entitled =
          (await this.platformEntitlementsService.isActive(platform)) &&
          (await this.platformEntitlementsService.hasFeature(platform, 'advanced_analytics'));
        if (!entitled) {
          run.skipped++;
          continue;
        }

        const result = await this.generatePlatformInsightService.execute(String(row.platform), InsightSource.WEEKLY);
        if (result) run.generated++;
        else run.skipped++;
      } catch (error) {
        run.failed++;
        this.logger.error(`weekly insight failed · platform=${String(row.platform)} · ${(error as Error).message}`);
      }
    }

    this.logger.log(`🧭 weekly insights · generated=${run.generated} skipped=${run.skipped} failed=${run.failed}`);
    return run;
  }
}
