import { Module } from '@nestjs/common';
import { BillingPaymentsWebhookModule } from './billing-payments/billing-payments.module';
import { PlatformPaymentsWebhookModule } from './platform-payments/platform-payments.module';

@Module({
  imports: [PlatformPaymentsWebhookModule, BillingPaymentsWebhookModule],
  exports: [PlatformPaymentsWebhookModule, BillingPaymentsWebhookModule],
})
export class WebhookDomainModule {}
