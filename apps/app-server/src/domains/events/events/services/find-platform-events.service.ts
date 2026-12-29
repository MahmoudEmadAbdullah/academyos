import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { UNRECORDED_OPERATIONS } from 'src/shared/constants';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Event, EventDocument } from '../schemas/event.schema';
import { EventRecordType } from '@academyos/enums';

export interface FindPlatformEventsInput {
  recordType?: EventRecordType;
  actor?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class FindPlatformEventsService {
  constructor(
    @InjectModel(Event.name) private readonly model: Model<EventDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(platformId: string, input: FindPlatformEventsInput = {}) {
    const query: FilterQuery<EventDocument> = {
      platform: new Types.ObjectId(platformId),
    };
    if (input.recordType) query.recordType = input.recordType;
    if (input.actor) query['actor.id'] = input.actor;
    query.type = { $nin: [...UNRECORDED_OPERATIONS] };

    return this.pagination.paginate(this.model, query, {
      page: input.page,
      limit: Math.min(Math.max(input.limit ?? 30, 1), 100),
      sort: '-occurredAt',
      select:
        'recordType type entity actor visitor session context payload occurredAt countKey',
    });
  }
}
