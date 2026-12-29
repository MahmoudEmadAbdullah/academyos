import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import {
  AnnouncePaymentService,
  ProcessBillingPaymentEventService,
  ReceiveBillingWebhookService,
  ResolveBillingReturnService,
} from './services';

const services = [AnnouncePaymentService, ProcessBillingPaymentEventService, ReceiveBillingWebhookService, ResolveBillingReturnService];

@Module({
  imports: [NotifyModule, UsersModule, PlatformsModule],
  providers: [...services],
  exports: [...services],
})
export class BillingPaymentsWebhookModule {}
