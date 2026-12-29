import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Event, EventDocument } from 'src/domains/events/events/schemas/event.schema';
import {
  PlatformDailyStats,
  PlatformDailyStatsDocument,
} from 'src/domains/events/events/schemas/platform-daily-stats.schema';
import { pastDayKeys } from 'src/domains/events/events/utils/day-key.util';
import { PlatformMetrics, PlatformMetricsDocument } from '../schemas/platform-metrics.schema';
import { BusinessEvents, StorefrontEvents } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ComputeMetricsInput {
  platform: Types.ObjectId;
  createdAt: Date;
  coursesPublished: number;
  studentsTotal: number;
  now: Date;
}

@Injectable()
export class ComputePlatformMetricsService {
  constructor(
    @InjectModel(PlatformDailyStats.name) private readonly statsModel: Model<PlatformDailyStatsDocument>,
    @InjectModel(Event.name) private readonly eventModel: Model<EventDocument>,
    @InjectModel(PlatformMetrics.name) private readonly metricsModel: Model<PlatformMetricsDocument>,
  ) {}

  async execute(input: ComputeMetricsInput): Promise<PlatformMetricsDocument> {
    const { platform, now } = input;

    const rows = await this.statsModel.find({ platform }).select('day counts revenueMinor').lean();

    const days = pastDayKeys(90, now);
    const last30 = new Set(days.slice(0, 30));
    const prev30 = new Set(days.slice(30, 60));
    const last90 = new Set(days);

    const sum = (type: string, within?: Set<string>): number =>
      rows.reduce((total, row) => (!within || within.has(row.day) ? total + (row.counts?.[type] ?? 0) : total), 0);

    const enrollments30 = sum(BusinessEvents.ENROLLMENT_GRANTED, last30);
    const lessonsCompleted30 = sum(BusinessEvents.LESSON_COMPLETED, last30);

    const activeLearners = await this.eventModel.distinct('actor.id', {
      platform,
      type: { $in: [BusinessEvents.LESSON_STARTED, BusinessEvents.LESSON_COMPLETED] },
      occurredAt: { $gte: new Date(now.getTime() - 30 * DAY_MS) },
    });

    return this.metricsModel.findOneAndUpdate(
      { platform },
      {
        $set: {
          coursesPublished: input.coursesPublished,
          studentsTotal: input.studentsTotal,
          enrollmentsTotal: sum(BusinessEvents.ENROLLMENT_GRANTED),
          enrollments30,
          enrollmentsPrev30: sum(BusinessEvents.ENROLLMENT_GRANTED, prev30),
          enrollments90: sum(BusinessEvents.ENROLLMENT_GRANTED, last90),
          revenue30Minor: rows.reduce((total, row) => (last30.has(row.day) ? total + (row.revenueMinor ?? 0) : total), 0),
          lessonsCompleted30,
          activity30: enrollments30 + lessonsCompleted30 + sum(BusinessEvents.LESSON_STARTED, last30),
          activeLearners30: activeLearners.filter(Boolean).length,
          visits30: sum(StorefrontEvents.SESSION_STARTED, last30),
          ageDays: Math.max(0, Math.floor((now.getTime() - input.createdAt.getTime()) / DAY_MS)),
          calculatedAt: now,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }
}
