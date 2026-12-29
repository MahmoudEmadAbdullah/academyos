import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from '../schemas/notification.schema';
import { NotificationOwner, NotificationVisibility, ownerFilter } from './notification-scope';

@Injectable()
export class CountUnreadNotificationsService {
  constructor(@InjectModel(Notification.name) private readonly model: Model<NotificationDocument>) {}

  execute(owner: NotificationOwner, visible: NotificationVisibility): Promise<number> {
    return this.model.countDocuments({ ...ownerFilter(owner, visible), readAt: null });
  }
}
