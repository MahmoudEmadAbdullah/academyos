import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from 'src/infra/redis/redis.service';
import { FindVerifiedDomainService } from '../../platform-domains/services';
import { FindPlatformByIdService, FindPlatformBySubdomainService } from '../../platforms/services';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { ResolvePlatformBillingService } from 'src/domains/billing/entitlements/services';
import { isOpen } from 'src/domains/billing/entitlements/utils/resolve-entitlements.util';
import { PlatformStatus } from '@academyos/enums';

const CACHE_TTL_SEC = 60;
const cacheKey = (host: string) => `platform:host:${host}`;

@Injectable()
export class ResolvePlatformByHostService {
  private readonly mainDomain: string;

  constructor(
    config: ConfigService,
    private readonly redis: RedisService,
    private readonly findPlatformBySubdomainService: FindPlatformBySubdomainService,
    private readonly findVerifiedDomainService: FindVerifiedDomainService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
  ) {
    this.mainDomain = config.get<string>('mainPlatformDomain') ?? 'academyos.example';
  }

  async execute(
    rawHost: string,
    options?: { allowSuspended?: boolean },
  ): Promise<PlatformDocument> {
    const host = rawHost.trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '');
    const key = cacheKey(host);

    const cached = await this.redis.get(key);
    if (cached) {
      const platform = await this.findActive(cached, options?.allowSuspended);
      if (platform) return this.allowHost(host, platform);
      await this.redis.del(key);
    }

    const platformId = await this.lookup(host);
    const platform = platformId ? await this.findActive(platformId, options?.allowSuspended) : null;
    if (!platform) throw new NotFoundException('المنصة غير موجودة أو موقوفة');

    await this.redis.set(key, platformId!, CACHE_TTL_SEC);
    return this.allowHost(host, platform);
  }

  private async allowHost(host: string, platform: PlatformDocument): Promise<PlatformDocument> {
    if (host.endsWith(`.${this.mainDomain}`)) return platform;

    const billing = await this.resolvePlatformBillingService.execute(platform);
    if (isOpen(billing.values.custom_domains)) return platform;

    throw new NotFoundException({
      code: 'DOMAIN_NOT_IN_PLAN',
      message: 'هذا النطاق غير مفعّل حاليًّا',
      details: { redirectHost: `${platform.subdomain}.${this.mainDomain}` },
    });
  }

  private async findActive(platformId: string, allowSuspended = false): Promise<PlatformDocument | null> {
    try {
      const platform = await this.findPlatformByIdService.execute(platformId);
      return allowSuspended || platform.status === PlatformStatus.ACTIVE ? platform : null;
    } catch {
      return null;
    }
  }

  private async lookup(host: string): Promise<string | null> {
    const suffix = `.${this.mainDomain}`;

    if (host.endsWith(suffix)) {
      const subdomain = host.slice(0, -suffix.length);
      if (subdomain.includes('.')) return null;
      const platform = await this.findPlatformBySubdomainService.execute(subdomain);
      return platform ? String(platform._id) : null;
    }

    const domain = await this.findVerifiedDomainService.execute(host);
    return domain ? String(domain.platform) : null;
  }
}
