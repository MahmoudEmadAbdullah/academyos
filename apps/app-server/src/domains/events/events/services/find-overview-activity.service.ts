import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Event, EventDocument } from '../schemas/event.schema';
import { STUDENT_ACTIVITY_EVENTS, actionArea } from '../utils/overview-activity.util';
import { EventActorType, EventRecordType, PlatformAction } from '@academyos/enums';

const OWNER_ONLY_AREAS = new Set(['platform_members', 'platform_domains', 'platform_whatsapp']);

export type ActivityViewer =
  | { owner: true }
  | { owner: false; user: string; actions: string[]; scoped: boolean };

@Injectable()
export class FindOverviewActivityService {
  constructor(@InjectModel(Event.name) private readonly model: Model<EventDocument>) {}

  team(platformId: string, viewer: ActivityViewer, input: { before?: Date | null; limit: number }) {
    const query: FilterQuery<EventDocument> = {
      platform: new Types.ObjectId(platformId),
      recordType: EventRecordType.OPERATION,
      'actor.kind': EventActorType.STAFF,
      'payload.ok': true,
      'payload.actions.0': { $exists: true },
    };
    if (input.before) query.occurredAt = { $lt: input.before };

    if (!viewer.owner) {
      const mine = { 'actor.id': viewer.user };
      if (viewer.scoped) {
        Object.assign(query, mine);
      } else {
        const areas = new Set(viewer.actions.map(actionArea).filter((area) => !OWNER_ONLY_AREAS.has(area)));
        const visible = Object.values(PlatformAction).filter((action) => areas.has(actionArea(action)));
        query.$or = [mine, { 'payload.actions': { $in: visible } }];
      }
    }
    return this.find(query, input.limit);
  }

  students(platformId: string, input: { before?: Date | null; limit: number }) {
    const query: FilterQuery<EventDocument> = {
      platform: new Types.ObjectId(platformId),
      recordType: EventRecordType.BUSINESS,
      type: { $in: STUDENT_ACTIVITY_EVENTS },
    };
    if (input.before) query.occurredAt = { $lt: input.before };
    return this.find(query, input.limit);
  }

  private find(query: FilterQuery<EventDocument>, limit: number) {
    return this.model
      .find(query)
      .sort({ occurredAt: -1 })
      .limit(Math.min(Math.max(limit, 1), 100))
      .select('type entity actor payload occurredAt')
      .lean();
  }
}
