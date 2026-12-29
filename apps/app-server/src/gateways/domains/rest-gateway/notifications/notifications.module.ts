import { Module } from '@nestjs/common';
import { NotificationStreamModule } from 'src/domains/notifications/stream/stream.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { RestNotificationsStreamController } from './controllers/notifications-stream.controller';
import { RestStudentSessionGuard } from './guards/rest-student-session.guard';
import { RestUserSessionGuard } from './guards/rest-user-session.guard';

@Module({
  imports: [NotificationStreamModule, GatewaySharedModule],
  controllers: [RestNotificationsStreamController],
  providers: [RestUserSessionGuard, RestStudentSessionGuard],
})
export class RestNotificationsDomainModule {}
