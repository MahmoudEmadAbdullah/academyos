import { Module } from '@nestjs/common';
import { RestHealthModule } from './health/health.module';
import { RestWebhookDomainModule } from './webhook/webhook.module';
import { RestCdnDomainModule } from './cdn/cdn.module';
import { RestAssistantDomainModule } from './assistant/assistant.module';
import { RestNotificationsDomainModule } from './notifications/notifications.module';
import { RestMarketingDomainModule } from './marketing/marketing.module';
import { RestGuardiansDomainModule } from './guardians/guardians.module';
import { RestAppsDomainModule } from './apps/apps.module';

@Module({
  imports: [RestHealthModule, RestWebhookDomainModule, RestCdnDomainModule, RestAssistantDomainModule, RestNotificationsDomainModule, RestMarketingDomainModule, RestGuardiansDomainModule, RestAppsDomainModule],
})
export class RestGatewayModule {}
