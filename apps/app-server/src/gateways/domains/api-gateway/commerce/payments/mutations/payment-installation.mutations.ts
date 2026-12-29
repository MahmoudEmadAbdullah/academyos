import { UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  ConfigurePaymentInstallationService,
  InstallPaymentProviderService,
  ReorderPaymentInstallationsService,
  SetPaymentInstallationEnabledService,
  TestPaymentInstallationService,
  UninstallPaymentInstallationService,
} from 'src/domains/commerce/payment-installations/services';
import { PaymentInstallationDocument } from 'src/domains/commerce/payment-installations/schemas/payment-installation.schema';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiConfigurePaymentInput } from '../inputs/payment.inputs';
import { ApiPaymentActionResponse, ApiPaymentInstallationResponse } from '../models/payment.model';
import { toApiInstallation } from '../models/payment.mapper';
import { PaymentProviderKey, PaymentProviderKind, PlatformAction } from '@academyos/enums';

@Resolver()
export class PaymentInstallationMutations {
  private readonly apiOrigin: string;

  constructor(
    config: ConfigService,
    private readonly installPaymentProviderService: InstallPaymentProviderService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly configurePaymentInstallationService: ConfigurePaymentInstallationService,
    private readonly testPaymentInstallationService: TestPaymentInstallationService,
    private readonly setPaymentInstallationEnabledService: SetPaymentInstallationEnabledService,
    private readonly uninstallPaymentInstallationService: UninstallPaymentInstallationService,
    private readonly reorderPaymentInstallationsService: ReorderPaymentInstallationsService,
  ) {
    this.apiOrigin = config.get<string>('publicApiOrigin') ?? '';
  }

  private respond(installation: PaymentInstallationDocument, message: string): ApiPaymentInstallationResponse {
    return {
      success: true,
      message,
      installation: toApiInstallation(installation, getProvider(installation.provider), { apiOrigin: this.apiOrigin }),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentInstallationResponse, { name: 'installPaymentProvider', description: 'بيبدأ متقفل لحد ما يتظبط' })
  async installPaymentProvider(
    @Args('provider', { type: () => PaymentProviderKey }) provider: PaymentProviderKey,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiPaymentInstallationResponse> {
    if (getProvider(provider).kind !== PaymentProviderKind.MANUAL) {
      await this.platformEntitlementsService.requireFeature(platform, 'online_payments');
    }
    const installation = await this.installPaymentProviderService.execute(String(platform._id), provider, userId ?? null);
    return this.respond(installation, 'تم التثبيت — يُرجى إكمال البيانات');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentInstallationResponse, { name: 'configurePaymentInstallation' })
  async configurePaymentInstallation(
    @Args('input') input: ApiConfigurePaymentInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaymentInstallationResponse> {
    const installation = await this.configurePaymentInstallationService.execute(String(platform._id), input.installation, {
      label: input.label,
      values: Object.fromEntries(input.values.map(({ key, value }) => [key, value])),
    });
    return this.respond(installation, 'تم الحفظ');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentInstallationResponse, { name: 'testPaymentInstallation', description: 'بيكلّم المزوّد بالمفاتيح المحفوظة' })
  async testPaymentInstallation(
    @Args('installation', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaymentInstallationResponse> {
    const installation = await this.testPaymentInstallationService.execute(String(platform._id), id);
    return this.respond(installation, installation.lastTestOk ? 'الاتصال شغّال' : 'الاتصال فشل');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentInstallationResponse, { name: 'setPaymentInstallationEnabled' })
  async setPaymentInstallationEnabled(
    @Args('installation', { type: () => ID }) id: string,
    @Args('enabled', { type: () => Boolean }) enabled: boolean,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaymentInstallationResponse> {
    const installation = await this.setPaymentInstallationEnabledService.execute(String(platform._id), id, enabled);
    return this.respond(installation, enabled ? 'الطريقة ظاهرة للطلاب' : 'الطريقة مخفية');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentActionResponse, { name: 'uninstallPaymentInstallation', description: 'المفاتيح بتتمسح' })
  async uninstallPaymentInstallation(
    @Args('installation', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaymentActionResponse> {
    await this.uninstallPaymentInstallationService.execute(String(platform._id), id);
    return { success: true, message: 'تمت الإزالة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_WRITE)
  @Mutation(() => ApiPaymentActionResponse, { name: 'reorderPaymentInstallations', description: 'الترتيب في صفحة الدفع' })
  async reorderPaymentInstallations(
    @Args('installations', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaymentActionResponse> {
    await this.reorderPaymentInstallationsService.execute(String(platform._id), ids);
    return { success: true, message: 'تم الترتيب' };
  }
}
