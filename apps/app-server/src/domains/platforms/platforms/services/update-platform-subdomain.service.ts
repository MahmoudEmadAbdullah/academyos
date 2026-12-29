import { BadRequestException, Injectable } from '@nestjs/common';
import { PlatformDocument } from '../schemas/platform.schema';
import { FindPlatformByIdService } from './find-platform-by-id.service';
import { CheckSubdomainAvailabilityService } from './check-subdomain-availability.service';
import { SUBDOMAIN_CHANGE_COOLDOWN_DAYS } from '@academyos/constants';

@Injectable()
export class UpdatePlatformSubdomainService {
  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly checkSubdomainAvailabilityService: CheckSubdomainAvailabilityService,
  ) {}

  async execute(platformId: string, rawSubdomain: string): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);

    const subdomain = await this.checkSubdomainAvailabilityService.execute(rawSubdomain, {
      exceptPlatformId: platformId,
    });
    if (subdomain === platform.subdomain) return platform;

    if (platform.subdomainChangedAt) {
      const nextAllowed = platform.subdomainChangedAt.getTime() + SUBDOMAIN_CHANGE_COOLDOWN_DAYS * 86_400_000;
      if (Date.now() < nextAllowed) {
        const days = Math.ceil((nextAllowed - Date.now()) / 86_400_000);
        throw new BadRequestException(`يمكنك تغيير الاسم بعد ${days} يوم`);
      }
    }

    const now = new Date();
    platform.previousSubdomains.push({ subdomain: platform.subdomain, releasedAt: now });
    platform.subdomain = subdomain;
    platform.subdomainChangedAt = now;

    return platform.save();
  }
}
