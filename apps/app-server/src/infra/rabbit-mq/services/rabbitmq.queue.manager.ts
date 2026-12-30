import { Injectable, Logger } from '@nestjs/common';
import type { Replies } from 'amqplib';
import { RabbitMqChannelManager } from './rabbitmq.channel.manager';

@Injectable()
export class RabbitMqQueueManager {
  private readonly logger = new Logger(RabbitMqQueueManager.name);

  constructor(private readonly channelManager: RabbitMqChannelManager) {}

  async assertQueue(
    queueName: string,
    deadLetterQueueName?: string,
  ): Promise<Replies.AssertQueue> {
    const channel = await this.channelManager.getChannel();

    if (!channel) {
      throw new Error(`مفيش قناة RabbitMQ — تعذّر حجز الطابور [${queueName}]`);
    }

    try {
      if (deadLetterQueueName) {
        await channel.assertQueue(deadLetterQueueName, {
          durable: true,
          arguments: {
            'x-message-ttl': 5000,
            'x-dead-letter-exchange': '',
            'x-dead-letter-routing-key': queueName,
          },
        });

        const main = await channel.assertQueue(queueName, {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': '',
            'x-dead-letter-routing-key': deadLetterQueueName,
          },
        });
        this.logger.log(`✅ Queue [${queueName}] asserted successfully`);
        return main;
      }

      const plain = await channel.assertQueue(queueName, { durable: true });

      this.logger.log(`✅ Queue [${queueName}] asserted successfully`);
      return plain;
    } catch (err) {
      this.logger.error(
        `❌ Failed to assert queue [${queueName}]: ${(err as Error).message}`,
      );
      throw err;
    }
  }
}
