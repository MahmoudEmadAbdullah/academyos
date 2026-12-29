import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter } from 'events';
import { connect, ChannelModel } from 'amqplib';

const RETRY_MIN_MS = 5_000;
const RETRY_MAX_MS = 30_000;

@Injectable()
export class RabbitMqConnection extends EventEmitter {
  private connection: ChannelModel | null = null;
  private connecting: Promise<ChannelModel | null> | null = null;
  private retryTimer: NodeJS.Timeout | null = null;
  private retryDelay = RETRY_MIN_MS;
  private closed = false;
  private readonly logger = new Logger(RabbitMqConnection.name);

  constructor(private readonly config: ConfigService) {
    super();
  }

  async getConnection(): Promise<ChannelModel | null> {
    if (this.connection) return this.connection;

    this.connecting ??= this.connect().finally(() => {
      this.connecting = null;
    });

    return this.connecting;
  }

  private async connect(): Promise<ChannelModel | null> {
    const uri =
      this.config.get<string>('RABBITMQ_URI') ??
      'amqp://guest:guest@127.0.0.1:5672';

    try {
      this.connection = await connect(uri, { heartbeat: 20 });
      this.logger.log('✅ Connected to RabbitMQ');
      this.retryDelay = RETRY_MIN_MS;
      this.handleConnectionEvents();
      this.emit('connected', this.connection);
    } catch (error) {
      const cause = error as { code?: string; message?: string };

      this.logger.error(
        `❌ RabbitMQ connection failed [${new URL(uri).host}]: ` +
          `${cause.code ?? cause.message ?? String(error)}`,
      );

      this.scheduleRetry();
    }

    return this.connection;
  }

  private handleConnectionEvents() {
    this.connection?.on('close', () => {
      this.logger.warn('⚠️ RabbitMQ connection closed! Retrying...');
      this.connection = null;
      this.scheduleRetry();
    });

    this.connection?.on('error', (err) => {
      this.logger.error(`❌ RabbitMQ connection error: ${err.message}`);
      this.connection = null;
      this.scheduleRetry();
    });
  }

  private scheduleRetry() {
    if (this.closed || this.retryTimer) return;

    this.logger.warn(
      `🔁 Reconnecting to RabbitMQ in ${this.retryDelay / 1000}s...`,
    );

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.retryDelay = Math.min(this.retryDelay * 2, RETRY_MAX_MS);
      void this.getConnection();
    }, this.retryDelay);

    this.retryTimer.unref?.();
  }

  async close() {
    this.closed = true;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;

    await this.connection?.close().catch(() => undefined);
    this.connection = null;
    this.connecting = null;
  }
}
