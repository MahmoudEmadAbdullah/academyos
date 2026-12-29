import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PlatformHealth, PlatformHealthDocument } from '../schemas/platform-health.schema';
import { PlatformMetrics, PlatformMetricsDocument } from '../schemas/platform-metrics.schema';
import { PlatformStage } from '@academyos/enums';

export interface FindAllPlatformHealthInput {
  stage?: PlatformStage;
  search?: string;
  page?: number;
  limit?: number;
}

// Reads across all tenants: expose it through the admin gateway only.
@Injectable()
export class FindAllPlatformHealthService {
  constructor(
    @InjectModel(PlatformHealth.name) private readonly healthModel: Model<PlatformHealthDocument>,
    @InjectModel(PlatformMetrics.name) private readonly metricsModel: Model<PlatformMetricsDocument>,
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(input: FindAllPlatformHealthInput) {
    const query: FilterQuery<PlatformHealthDocument> = {};
    if (input.stage) query.stage = input.stage;

    const search = input.search?.trim();
    if (search) {
      const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = await this.platformModel
        .find({ deleted: false, $or: [{ subdomain: { $regex: pattern, $options: 'i' } }, { name: { $regex: pattern, $options: 'i' } }] })
        .select('_id')
        .limit(500)
        .lean();
      query.platform = { $in: matches.map((row) => row._id) };
    }

    const result = await this.pagination.paginate(this.healthModel, query, {
      page: input.page,
      limit: input.limit,
      sort: 'since',
      populate: [{ path: 'platform', select: 'name subdomain status createdAt' }],
    });

    const metrics = await this.metricsModel
      .find({ platform: { $in: result.data.map((row) => (row.platform as unknown as { _id: unknown })?._id ?? row.platform) } })
      .lean();
    const byPlatform = new Map(metrics.map((row) => [String(row.platform), row]));

    return {
      data: result.data.map((health) => ({
        health,
        metrics: byPlatform.get(String((health.platform as unknown as { _id: unknown })?._id ?? health.platform)) ?? null,
      })),
      pagination: result.pagination,
    };
  }
}
