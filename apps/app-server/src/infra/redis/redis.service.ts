import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private ready = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const host = this.configService.get<string>('REDIS_HOST');
    if (!host) {
      this.logger.log('⏭️  Redis غير مفعّل (REDIS_HOST غير محدّد)');
      return;
    }

    this.client = new Redis({
      host,
      port: Number(this.configService.get('REDIS_PORT') ?? 6379),
      password: this.configService.get<string>('REDIS_PASSWORD') || undefined,
      connectTimeout: 10_000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: false,
      retryStrategy: (times) => Math.min(times * 500, 5_000),
    });

    this.client.on('ready', () => {
      this.ready = true;
      this.logger.log('✅ Redis client ready');
    });

    this.client.on('error', (error) => {
      if (this.ready) this.logger.warn(`Redis error: ${error.message}`);
      this.ready = false;
    });

    this.client.on('end', () => {
      this.ready = false;
    });
  }

  async onModuleDestroy() {
    await this.client?.quit().catch(() => undefined);
  }

  get isReady(): boolean {
    return this.ready && !!this.client;
  }

  getClient(): Redis | null {
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    if (!this.isReady) return null;
    try {
      return await this.client!.get(key);
    } catch {
      return null;
    }
  }

  async set(key: string, value: string, ttlSec?: number): Promise<void> {
    if (!this.isReady) return;
    try {
      if (ttlSec && ttlSec > 0) {
        await this.client!.set(key, value, 'EX', ttlSec);
      } else {
        await this.client!.set(key, value);
      }
    } catch {
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (!this.isReady || !keys.length) return;
    try {
      await this.client!.del(...keys);
    } catch {
    }
  }
}
