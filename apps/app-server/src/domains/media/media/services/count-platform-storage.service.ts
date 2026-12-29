import { Injectable, OnModuleInit } from '@nestjs/common';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import { GetPlatformMediaUsageService } from './get-platform-media-usage.service';

const MB = 1024 * 1024;

@Injectable()
export class CountPlatformStorageService implements OnModuleInit {
  constructor(
    private readonly getPlatformMediaUsageService: GetPlatformMediaUsageService,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('storage_mb', (platformId) => this.execute(platformId));
  }

  async execute(platformId: string): Promise<number> {
    const usage = await this.getPlatformMediaUsageService.used(platformId);
    return Math.ceil(usage.usedBytes / MB);
  }
}
