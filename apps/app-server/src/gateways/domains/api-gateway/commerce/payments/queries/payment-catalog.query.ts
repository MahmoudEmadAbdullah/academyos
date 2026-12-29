import { UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Query, Resolver } from '@nestjs/graphql';
import { FindPaymentCatalogService, InstallationConfigService } from 'src/domains/commerce/payment-installations/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPaymentCatalogResponse } from '../models/payment.model';
import { toApiProvider } from '../models/payment.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PaymentCatalogQuery {
  private readonly apiOrigin: string;

  constructor(
    config: ConfigService,
    private readonly findPaymentCatalogService: FindPaymentCatalogService,
    private readonly installationConfigService: InstallationConfigService,
  ) {
    this.apiOrigin = config.get<string>('publicApiOrigin') ?? '';
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Query(() => ApiPaymentCatalogResponse, { name: 'paymentCatalog', description: 'طرق الدفع المتاحة واللي المنصّة ثبّتته' })
  async paymentCatalog(@CurrentPlatform() platform: PlatformDocument): Promise<ApiPaymentCatalogResponse> {
    const entries = await this.findPaymentCatalogService.execute(String(platform._id));
    return {
      success: true,
      message: 'تم جلب طرق الدفع',
      providers: entries.map(({ provider, installations }) =>
        toApiProvider(provider, installations, { apiOrigin: this.apiOrigin }),
      ),
      secretsReady: this.installationConfigService.canStoreSecrets,
    };
  }
}
