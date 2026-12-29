import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Event, EventDocument } from '../schemas/event.schema';
import { periodStart } from '../utils/period-range.util';
import { AnalyticsPeriod, BusinessEvents, StorefrontEvents } from '@academyos/enums';

export interface CourseViewer {
  accounts: string[];
  lastViewedAt: Date;
}

@Injectable()
export class FindCourseViewersService {
  constructor(@InjectModel(Event.name) private readonly model: Model<EventDocument>) {}

  async execute(platformId: string, period: AnalyticsPeriod, now: Date = new Date()): Promise<Map<string, CourseViewer[]>> {
    const platform = new Types.ObjectId(platformId);

    const rows = await this.model.aggregate<{
      _id: { slug: string; visitor: string };
      accounts: Array<string | null>;
      lastViewedAt: Date;
    }>([
      {
        $match: {
          platform,
          type: StorefrontEvents.COURSE_VIEWED,
          occurredAt: { $gte: periodStart(period, now) },
          'entity.kind': 'course',
          visitor: { $type: 'string' },
        },
      },
      {
        $group: {
          _id: { slug: '$entity.id', visitor: '$visitor' },
          accounts: { $addToSet: '$actor.id' },
          lastViewedAt: { $max: '$occurredAt' },
        },
      },
    ]);
    if (!rows.length) return new Map();

    const visitors = [...new Set(rows.map((row) => row._id.visitor))];
    const identified = await this.model
      .find({ platform, type: BusinessEvents.VISITOR_IDENTIFIED, visitor: { $in: visitors } })
      .select('visitor entity')
      .lean();

    const accountsOf = new Map<string, Set<string>>();
    for (const row of identified) {
      if (!row.visitor || !row.entity?.id) continue;
      if (!accountsOf.has(row.visitor)) accountsOf.set(row.visitor, new Set());
      accountsOf.get(row.visitor)!.add(String(row.entity.id));
    }

    const viewers = new Map<string, CourseViewer[]>();
    for (const row of rows) {
      const accounts = new Set(accountsOf.get(row._id.visitor) ?? []);
      for (const id of row.accounts) if (id) accounts.add(String(id));

      if (!viewers.has(row._id.slug)) viewers.set(row._id.slug, []);
      viewers.get(row._id.slug)!.push({ accounts: [...accounts], lastViewedAt: row.lastViewedAt });
    }
    return viewers;
  }
}
