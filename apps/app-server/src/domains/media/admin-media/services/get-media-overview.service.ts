import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OVERVIEW_TIMEZONE, fillSeries, resolveOverviewRange, startOfCairoDay, sum } from 'src/shared/utils/day-series.util';
import { loadInternalScope, notIn } from 'src/shared/utils/internal-scope.util';
import { Media, MediaDocument } from '../../media/schemas/media.schema';
import { MediaStatus } from '@academyos/enums';

export interface MediaOverviewMetric {
  key: string;
  total: number;
  previous: number;
  series: number[];
}

export interface MediaOverview {
  days: string[];
  metrics: MediaOverviewMetric[];
  averageBytes: number;
  activeDays: number;
  dailyRate: number;
  internalPlatforms: number;
  internalUsers: number;
}

@Injectable()
export class GetMediaOverviewService {
  constructor(@InjectModel(Media.name) private readonly model: Model<MediaDocument>) {}

  async execute(input: { from?: string | null; to?: string | null; includeInternal?: boolean | null }): Promise<MediaOverview> {
    const { days, previousDays } = resolveOverviewRange(input.from, input.to, new Date());
    const internal = await loadInternalScope(this.model.db);

    const start = startOfCairoDay(previousDays[0]);
    const end = new Date(startOfCairoDay(days[days.length - 1]).getTime() + 25 * 60 * 60 * 1000);

    const rows = await this.model.aggregate<{ _id: string; files: number; bytes: number }>([
      {
        $match: {
          status: MediaStatus.READY,
          createdAt: { $gte: start, $lt: end },
          ...(input.includeInternal ? {} : notIn('platform', internal.platforms)),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: OVERVIEW_TIMEZONE } },
          files: { $sum: 1 },
          bytes: { $sum: { $ifNull: ['$sizeInBytes', 0] } },
        },
      },
    ]);

    const metric = (key: 'files' | 'bytes'): MediaOverviewMetric => {
      const values = rows.map((row) => ({ _id: row._id, value: row[key] }));
      const series = fillSeries(days, values);
      return { key, total: sum(series), previous: sum(fillSeries(previousDays, values)), series };
    };

    const files = metric('files');
    const bytes = metric('bytes');
    const activeDays = files.series.filter((value) => value > 0).length;

    return {
      days,
      metrics: [files, bytes],
      averageBytes: files.total ? Math.round(bytes.total / files.total) : 0,
      activeDays,
      dailyRate: activeDays ? Math.round(files.total / activeDays) : 0,
      internalPlatforms: internal.platforms.length,
      internalUsers: internal.users.length,
    };
  }
}
