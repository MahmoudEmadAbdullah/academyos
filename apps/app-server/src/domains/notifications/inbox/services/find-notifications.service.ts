import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NOTIFICATIONS_PAGE_SIZE } from 'src/shared/constants';
import { Notification, NotificationDocument } from '../schemas/notification.schema';
import { NotificationOwner, NotificationVisibility, ownerFilter } from './notification-scope';

export interface FindNotificationsInput {
  before?: string | null;
  unreadOnly?: boolean;
  limit?: number;
}

@Injectable()
export class FindNotificationsService {
  constructor(@InjectModel(Notification.name) private readonly model: Model<NotificationDocument>) {}

  async execute(owner: NotificationOwner, visible: NotificationVisibility, input: FindNotificationsInput = {}) {
    const limit = Math.min(Math.max(input.limit ?? NOTIFICATIONS_PAGE_SIZE, 1), NOTIFICATIONS_PAGE_SIZE);
    const filter: Record<string, unknown> = ownerFilter(owner, visible);
    if (input.unreadOnly) filter.readAt = null;
    if (input.before && Types.ObjectId.isValid(input.before)) filter._id = { $lt: new Types.ObjectId(input.before) };

    const rows = await this.model.find(filter).sort({ _id: -1 }).limit(limit + 1).lean<(Notification & { _id: Types.ObjectId })[]>();
    return { items: rows.slice(0, limit), hasMore: rows.length > limit };
  }
}
