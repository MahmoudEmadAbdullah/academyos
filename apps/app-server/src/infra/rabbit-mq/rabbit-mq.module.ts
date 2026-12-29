import { Global, Module } from '@nestjs/common';
import { RabbitMqService } from './rabbit-mq.service';
import { RabbitMqConnection } from './services/rabbitmq.connection';
import { RabbitMqChannelManager } from './services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from './services/rabbitmq.queue.manager';
import { EmailsModule } from 'src/domains/notifications/emails/emails.module';
import { PlatformPaymentsWebhookModule } from 'src/domains/webhook/platform-payments/platform-payments.module';
import { BillingPaymentsWebhookModule } from 'src/domains/webhook/billing-payments/billing-payments.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { NotificationDispatchModule } from 'src/domains/notifications/dispatch/dispatch.module';
import { CommunityModule } from 'src/domains/community/community/community.module';
import { CONSUMERS } from './consumers';

@Global()
@Module({
  imports: [EmailsModule, PlatformPaymentsWebhookModule, BillingPaymentsWebhookModule, MediaModule, ExamsDomainModule, NotificationDispatchModule, CommunityModule],
  providers: [
    RabbitMqService,
    RabbitMqConnection,
    RabbitMqChannelManager,
    RabbitMqQueueManager,
    ...CONSUMERS,
  ],
  exports: [RabbitMqService, RabbitMqChannelManager, RabbitMqQueueManager],
})

export class RabbitMqModule { }
