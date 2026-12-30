import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { RabbitMqConnection } from './services/rabbitmq.connection';
import { RabbitMqChannelManager } from './services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from './services/rabbitmq.queue.manager';

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);

  constructor(
    private readonly connectionManager: RabbitMqConnection,
    private readonly channelManager: RabbitMqChannelManager,
    private readonly queueManager: RabbitMqQueueManager,
  ) {}

  async onModuleInit() {
    const channel = await this.channelManager.getChannel();

    if (!channel) {
      this.logger.warn('⚠️ RabbitMQ مش متاح — الطوابير مؤجّلة، والتطبيق شغّال');
      return;
    }

    this.logger.log('🐇 RabbitMQ initialized');
  }

  async onModuleDestroy() {
    await this.channelManager.close();
    await this.connectionManager.close();
    this.logger.log('🔌 RabbitMQ connection closed');
  }

  async pushToQueue(
    queueName: string,
    data: any,
    options?: { useDLQ?: boolean; dlqName?: string; confirm?: boolean },
  ): Promise<boolean> {
    try {
      const dlqName = options?.useDLQ
        ? options?.dlqName || `${queueName}-dead-letter`
        : undefined;
      const channel = await this.channelManager.getChannel();

      if (!channel) {
        this.logger.error(
          `❌ [${queueName}] الرسالة ماتبعتتش — مفيش اتصال بـRabbitMQ`,
        );
        return false;
      }

      await this.queueManager.assertQueue(queueName, dlqName);
      channel.sendToQueue(queueName, Buffer.from(JSON.stringify(data)), {
        persistent: true,
      });

      if (options?.confirm) await channel.waitForConfirms();

      this.logger.debug(`📤 Message sent to [${queueName}]`);
      return true;
    } catch (error) {
      this.logger.error(
        `❌ Failed to send message to [${queueName}]: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
