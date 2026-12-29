import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationPreference, NotificationPreferenceSchema } from './schemas/notification-preference.schema';
import { Notification, NotificationSchema } from './schemas/notification.schema';
import { CountUnreadNotificationsService, FindNotificationsService, MarkNotificationsReadService, NotificationPreferencesService } from './services';

const services = [FindNotificationsService, CountUnreadNotificationsService, MarkNotificationsReadService, NotificationPreferencesService];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: NotificationPreference.name, schema: NotificationPreferenceSchema },
    ]),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class NotificationInboxModule {}
