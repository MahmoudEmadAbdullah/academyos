import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const PURGE_TIMEOUT_MS = 3000;

@Injectable()
export class PurgeSiteCacheService {
  private readonly logger = new Logger(PurgeSiteCacheService.name);
  private readonly url: string | null;
  private readonly secret: string | null;

  constructor(config: ConfigService) {
    this.url = config.get<string>('landingRevalidateUrl') || null;
    this.secret = config.get<string>('landingRevalidateSecret') || null;
    if (!this.url || !this.secret) this.logger.warn('⏭️  إبطال كاش صفحة الهبوط غير مفعّل (URL أو SECRET ناقص)');
  }

  async execute(tags: string[]): Promise<void> {
    if (!this.url || !this.secret || !tags.length) return;
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': this.secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(PURGE_TIMEOUT_MS),
      });
      if (!response.ok) this.logger.warn(`إبطال كاش الهبوط رجع ${response.status}`);
    } catch (error) {
      this.logger.warn(`إبطال كاش الهبوط فشل · ${(error as Error).message}`);
    }
  }
}
