import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindPlatformDomainsService } from 'src/domains/platforms/platform-domains/services';

export const canonicalHost = (host: string): string =>
  host.trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '');

@Injectable()
export class ResolvePlatformHostsService {
  private readonly mainDomain: string;

  constructor(
    config: ConfigService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly findPlatformDomainsService: FindPlatformDomainsService,
  ) {
    this.mainDomain = config.get<string>('mainPlatformDomain') ?? 'academyos.example';
  }

  async execute(platformId: string): Promise<string[]> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    const domains = await this.findPlatformDomainsService.execute(platformId);

    const hosts = [
      canonicalHost(`${platform.subdomain}.${this.mainDomain}`),
      ...domains
        .filter((domain) => domain.verified && domain.enabled)
        .map((domain) => canonicalHost(domain.domain)),
    ];

    return [...new Set(hosts)];
  }
}
