import { runsBackgroundWork } from 'src/shared/config/app-role';
import { Logger, OnModuleInit } from '@nestjs/common';
import { ConfirmChannel } from 'amqplib';
import { RabbitMqChannelManager } from '../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../services/rabbitmq.queue.manager';

export abstract class BaseConsumer<T = unknown> implements OnModuleInit {
  protected abstract queueName: string;
  protected deadLetterQueueName?: string;
  protected prefetchCount = 1;
  protected readonly logger = new Logger(this.constructor.name);

  private subscribedTo: ConfirmChannel | null = null;

  constructor(
    protected readonly channelManager: RabbitMqChannelManager,
    protected readonly queueManager: RabbitMqQueueManager,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!runsBackgroundWork()) return;

    this.channelManager.on('channel.recreated', (channel: ConfirmChannel) => {
      this.logger.warn(
        `♻️ القناة اتعملت من جديد — إعادة اشتراك في [${this.queueName}]`,
      );
      void this.subscribe(channel);
    });

    const channel = await this.channelManager.getChannel();

    if (!channel) {
      this.logger.warn(
        `⏳ الوسيط مش متاح — الاشتراك في [${this.queueName}] مؤجّل لحد ما القناة تقوم`,
      );
      return;
    }

    await this.subscribe(channel);
  }

  private async subscribe(channel: ConfirmChannel): Promise<void> {
    if (this.subscribedTo === channel) return;
    this.subscribedTo = channel;

    await channel.prefetch(this.prefetchCount);

    const { consumerCount } = await this.queueManager.assertQueue(
      this.queueName,
      this.deadLetterQueueName,
    );

    if (consumerCount > 0) {
      this.logger.warn(
        `⚠️  [${this.queueName}] عليه ${consumerCount} مستهلك تاني قبل ما نشترك — ` +
          'الرسائل هتتوزّع بالدور. لو دي نسخة تانية من السيرفر شغّالة، أقفلها.',
      );
    }

    await channel.consume(
      this.queueName,
      async (message) => {
        if (!message) return;

        try {
          await this.handleMessage(JSON.parse(message.content.toString()) as T);
          channel.ack(message);
        } catch (error) {
          this.logger.error(`❌ فشل في [${this.queueName}]`, error as Error);
          channel.nack(message, false, false);
        }
      },
      { noAck: false },
    );

    this.logger.log(`👂 بيسمع على [${this.queueName}]`);
  }

  protected abstract handleMessage(data: T): Promise<void>;
}
