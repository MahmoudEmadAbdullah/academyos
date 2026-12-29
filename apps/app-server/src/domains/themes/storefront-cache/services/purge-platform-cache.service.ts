import { Injectable, Logger } from '@nestjs/common';
import { promises as dns } from 'node:dns';
import { isIP } from 'node:net';
import { ConfigService } from '@nestjs/config';
import { ResolvePlatformHostsService } from './resolve-platform-hosts.service';

const PURGE_TIMEOUT_MS = 3000;

@Injectable()
export class PurgePlatformCacheService {
  private readonly logger = new Logger(PurgePlatformCacheService.name);
  private readonly url: string | null;
  private readonly secret: string | null;

  constructor(
    config: ConfigService,
    private readonly resolvePlatformHostsService: ResolvePlatformHostsService,
  ) {
    this.url = config.get<string>('storefrontRevalidateUrl') || null;
    this.secret = config.get<string>('storefrontRevalidateSecret') || null;

    if (!this.url || !this.secret) {
      this.logger.warn('⏭️  إبطال كاش الـ storefront غير مفعّل (URL أو SECRET ناقص)');
    }
  }

  async execute(platformId: string): Promise<void> {
    if (!this.url || !this.secret) return;

    try {
      const hosts = await this.resolvePlatformHostsService.execute(platformId);
      if (!hosts.length) return;

      const tags = hosts.map((host) => `platform:${host}`);
      const targets = await this.targets(this.url);

      const results = await Promise.allSettled(
        targets.map((url) =>
          fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-revalidate-secret': this.secret! },
            body: JSON.stringify({ tags }),
            signal: AbortSignal.timeout(PURGE_TIMEOUT_MS),
          }),
        ),
      );

      const failed = results.filter((r) => r.status === 'rejected' || !r.value.ok).length;
      if (failed) {
        this.logger.warn(`إبطال الكاش فشل في ${failed} من ${targets.length} نسخة للمنصة ${platformId}`);
        return;
      }

      this.logger.log(`🧹 اتبطّل كاش (${targets.length} نسخة): ${tags.join(', ')}`);
    } catch (error) {
      this.logger.warn(`تعذّر إبطال كاش المنصة ${platformId}: ${(error as Error).message}`);
    }
  }

  private async targets(raw: string): Promise<string[]> {
    const base = new URL(raw);
    if (isIP(base.hostname) || base.hostname === 'localhost') return [raw];
    try {
      const ips = await dns.resolve4(base.hostname);
      if (ips.length <= 1) return [raw];
      return ips.map((ip) => {
        const url = new URL(raw);
        url.hostname = ip;
        return url.toString();
      });
    } catch {
      return [raw];
    }
  }
}
