import { Module } from '@nestjs/common';
import { PlatformPermissionsModule } from 'src/domains/platforms/platform-permissions/platform-permissions.module';
import { NotificationInboxModule } from '../inbox/inbox.module';
import { PresentNotificationsService } from './services';

@Module({
  imports: [NotificationInboxModule, PlatformPermissionsModule],
  providers: [PresentNotificationsService],
  exports: [PresentNotificationsService],
})
export class NotificationStreamModule {}
