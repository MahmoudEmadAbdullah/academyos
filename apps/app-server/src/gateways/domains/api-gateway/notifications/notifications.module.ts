import { Module } from '@nestjs/common';
import { NotificationInboxModule } from 'src/domains/notifications/inbox/inbox.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AccountNotificationsResolver } from './account-notifications.resolver';
import { NotificationsResolver } from './notifications.resolver';
import { StudentNotificationsResolver } from './student-notifications.resolver';

@Module({
  imports: [NotificationInboxModule, GatewaySharedModule],
  providers: [NotificationsResolver, StudentNotificationsResolver, AccountNotificationsResolver],
})
export class ApiNotificationsDomainModule {}
