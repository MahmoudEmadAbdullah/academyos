import { Module } from '@nestjs/common';
import { PlatformPaymentsWebhookModule } from 'src/domains/webhook/platform-payments/platform-payments.module';
import { RestPlatformPaymentsWebhookController } from './controllers/platform-payments-webhook.controller';

@Module({
  imports: [PlatformPaymentsWebhookModule],
  controllers: [RestPlatformPaymentsWebhookController],
})
export class RestPlatformPaymentsModule {}
