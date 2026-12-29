import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { PlatformPermissionsModule } from 'src/domains/platforms/platform-permissions/platform-permissions.module';
import { NotificationInboxModule } from '../inbox/inbox.module';
import { DispatchNotificationService } from './services';

@Module({
  imports: [NotificationInboxModule, PlatformPermissionsModule, PlatformAccountsModule],
  providers: [DispatchNotificationService],
  exports: [DispatchNotificationService],
})
export class NotificationDispatchModule {}
