import { Injectable, Logger } from '@nestjs/common';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';

export interface PlatformContext {
  platformName: string | null;
  subdomain: string;
  currency: string | null;
  userName: string | null;
}

@Injectable()
export class LoadPlatformContextService {
  private readonly logger = new Logger(LoadPlatformContextService.name);

  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly findUserByIdService: FindUserByIdService,
  ) {}

  async execute(platformId: string, userId: string): Promise<PlatformContext> {
    const platform = await this.findPlatformByIdService.execute(platformId);

    const [currency, user] = await Promise.all([
      this.resolvePlatformCurrencyService
        .execute(platform)
        .catch((error: Error) => {
          this.logger.warn(
            `currency lookup failed for platform=${platformId}: ${error?.message}`,
          );
          return null;
        }),
      this.findUserByIdService.execute(userId).catch(() => null),
    ]);

    return {
      platformName: platform.name ?? null,
      subdomain: platform.subdomain,
      currency,
      userName: user?.fullname ?? null,
    };
  }
}
