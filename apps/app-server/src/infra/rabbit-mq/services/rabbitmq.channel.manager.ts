import { Injectable, Logger } from '@nestjs/common';
import { ConfirmChannel } from 'amqplib';
import { EventEmitter } from 'events';
import { RabbitMqConnection } from './rabbitmq.connection';

@Injectable()
export class RabbitMqChannelManager extends EventEmitter {
  private channel: ConfirmChannel | null = null;
  private isRecreating = false;
  private readonly logger = new Logger(RabbitMqChannelManager.name);

  constructor(private readonly connectionManager: RabbitMqConnection) {
    super();

    this.connectionManager.on('connected', () => {
      if (!this.channel) void this.recreateChannel();
    });
  }

  // Returns null while the broker is down; callers must handle it.
  async getChannel(): Promise<ConfirmChannel | null> {
    if (this.channel) {
      return this.channel;
    }

    while (this.isRecreating) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    if (!this.channel) {
      await this.recreateChannel();
    }

    return this.channel;
  }

  async recreateChannel(): Promise<void> {
    if (this.isRecreating) return;
    this.isRecreating = true;

    try {
      const connection = await this.connectionManager.getConnection();

      if (!connection) {
        this.logger.warn('⚠️ مفيش اتصال بـRabbitMQ — القناة مؤجّلة');
        return;
      }

      this.channel = await connection.createConfirmChannel();

      this.logger.log('🔄 RabbitMQ channel (re)created');

      this.channel.on('close', () => {
        this.logger.warn('⚠️ Channel closed! Recreating...');
        this.channel = null;
        void this.recreateChannel();
      });

      this.channel.on('error', (err) => {
        this.logger.error(`❌ Channel error: ${err.message}`);
        this.channel = null;
        void this.recreateChannel();
      });

      this.emit('channel.recreated', this.channel);
    } catch (err) {
      this.logger.error(`❌ Failed to recreate channel: ${(err as Error).message}`);
    } finally {
      this.isRecreating = false;
    }
  }

  async close() {
    await this.channel?.close().catch(() => undefined);
    this.channel = null;
  }
}
