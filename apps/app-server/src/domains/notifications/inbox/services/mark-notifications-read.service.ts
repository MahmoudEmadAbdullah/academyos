import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NOTIFICATIONS_MARK_MAX } from 'src/shared/constants';
import { RealtimeBusService } from 'src/infra/realtime/realtime-bus.service';
import { NotificationSignal, notificationChannel } from '../notification-signal';
import { Notification, NotificationDocument } from '../schemas/notification.schema';
import { NotificationOwner, ownerFilter } from './notification-scope';

@Injectable()
export class MarkNotificationsReadService {
  constructor(
    @InjectModel(Notification.name) private readonly model: Model<NotificationDocument>,
    private readonly realtimeBusService: RealtimeBusService,
  ) {}

  async execute(owner: NotificationOwner, ids: string[] | 'all'): Promise<number> {
    const filter: Record<string, unknown> = { ...ownerFilter(owner, 'all'), readAt: null };
    let valid: string[] | null = null;
    if (ids !== 'all') {
      valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).slice(0, NOTIFICATIONS_MARK_MAX);
      if (!valid.length) return 0;
      filter._id = { $in: valid.map((id) => new Types.ObjectId(id)) };
    }
    const result = await this.model.updateMany(filter, { $set: { readAt: new Date() } });

    if (result.modifiedCount) {
      const signal: NotificationSignal = { kind: 'read', platform: owner.platform, ids: valid };
      void this.realtimeBusService.publish(notificationChannel(owner.recipientType, owner.recipient), signal);
    }
    return result.modifiedCount;
  }
}
