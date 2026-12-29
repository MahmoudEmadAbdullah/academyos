import { Module } from '@nestjs/common';
import { RestBillingPaymentsModule } from './billing-payments/billing-payments.module';
import { RestPlatformPaymentsModule } from './platform-payments/platform-payments.module';

@Module({ imports: [RestPlatformPaymentsModule, RestBillingPaymentsModule] })
export class RestWebhookDomainModule {}
