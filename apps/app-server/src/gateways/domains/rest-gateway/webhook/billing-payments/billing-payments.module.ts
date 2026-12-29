import { Module } from '@nestjs/common';
import { BillingPaymentsWebhookModule } from 'src/domains/webhook/billing-payments/billing-payments.module';
import { RestBillingPaymentsWebhookController } from './controllers/billing-payments-webhook.controller';

@Module({
  imports: [BillingPaymentsWebhookModule],
  controllers: [RestBillingPaymentsWebhookController],
})
export class RestBillingPaymentsModule {}
