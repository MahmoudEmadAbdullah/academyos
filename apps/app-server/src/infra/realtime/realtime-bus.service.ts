import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import type Redis from 'ioredis';
import { RedisService } from '../redis/redis.service';

type Handler = (message: unknown) => void;

@Injectable()
export class RealtimeBusService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(RealtimeBusService.name);
  private readonly handlers = new Map<string, Set<Handler>>();
  private subscriber: Redis | null = null;

  constructor(private readonly redisService: RedisService) {}

  onApplicationBootstrap() {
    const client = this.redisService.getClient();
    if (!client) return;
    this.subscriber = client.duplicate({ enableOfflineQueue: true, maxRetriesPerRequest: null });
    this.subscriber.on('message', (channel: string, raw: string) => this.deliver(channel, raw));
    this.subscriber.on('error', (error: Error) => this.logger.warn(`realtime subscriber · ${error.message}`));
  }

  async onModuleDestroy() {
    await this.subscriber?.quit().catch(() => undefined);
  }

  async publish(channel: string, message: unknown): Promise<void> {
    const raw = JSON.stringify(message);
    const client = this.redisService.getClient();
    if (this.subscriber && client && this.redisService.isReady) {
      try {
        await client.publish(channel, raw);
        return;
      } catch (error) {
        this.logger.warn(`realtime publish failed, delivering locally · ${(error as Error).message}`);
      }
    }
    this.deliver(channel, raw);
  }

  subscribe(channel: string, handler: Handler): () => void {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
      void this.subscriber?.subscribe(channel).catch((error: Error) => this.logger.warn(`subscribe ${channel} · ${error.message}`));
    }
    set.add(handler);

    return () => {
      const current = this.handlers.get(channel);
      if (!current?.delete(handler) || current.size) return;
      this.handlers.delete(channel);
      void this.subscriber?.unsubscribe(channel).catch(() => undefined);
    };
  }

  private deliver(channel: string, raw: string) {
    const set = this.handlers.get(channel);
    if (!set?.size) return;
    let message: unknown;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }
    for (const handler of set) {
      try {
        handler(message);
      } catch (error) {
        this.logger.warn(`realtime handler · ${(error as Error).message}`);
      }
    }
  }
}
