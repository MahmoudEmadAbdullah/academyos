import { BuyQuotaPackService, ManageQuotaPacksService } from 'src/domains/billing/quota-packs/services';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPlansService } from 'src/domains/billing/plans/services';
import {
  FindEntitlementCatalogService,
  MeterQuotaService,
  FindPlatformUsageService,
  ResolvePlatformBillingService,
} from 'src/domains/billing/entitlements/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { BillingExempt, CurrentPlatform, CurrentPlatformAccess, CurrentUser, CourseScoped } from 'src/gateways/shared/decorators';
import { FindCurrentSubscriptionService, SubscribeService } from 'src/domains/billing/subscriptions/services';
import { ATLAS_TOKENS_PER_CREDIT, TRIAL_DAYS } from 'src/shared/constants';
import { FindOrCreateWalletService } from 'src/domains/billing/wallets/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  ApiBillingPlansResponse,
  ApiPlatformEntitlementsResponse,
  ApiPlatformSubscriptionResponse,
  ApiSubscribeInput,
  ApiSubscribeResponse,
  ApiSubscriptionQuoteResponse,
  ApiAtlasCreditsResponse,
  ApiBuyQuotaPackResponse,
  ApiQuotaPacksResponse,
  toApiPlan,
  toApiQuotaPack,
  toApiQuote,
  toApiSubscription,
  toApiUsage,
} from './billing.models';
import { QuoteKind } from '@academyos/enums';

@Resolver()
export class BillingResolver {
  constructor(
    private readonly findPlansService: FindPlansService,
    private readonly meterQuotaService: MeterQuotaService,
    private readonly manageQuotaPacksService: ManageQuotaPacksService,
    private readonly buyQuotaPackService: BuyQuotaPackService,
    private readonly findEntitlementCatalogService: FindEntitlementCatalogService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly findPlatformUsageService: FindPlatformUsageService,
    private readonly findCurrentSubscriptionService: FindCurrentSubscriptionService,
    private readonly subscribeService: SubscribeService,
    private readonly findOrCreateWalletService: FindOrCreateWalletService,
  ) {}

  @Query(() => ApiBillingPlansResponse, { name: 'billingPlans', description: 'الباقات المدفوعة الظاهرة وأسعارها' })
  async billingPlans(): Promise<ApiBillingPlansResponse> {
    const [plans, catalog] = await Promise.all([
      this.findPlansService.execute({ publicOnly: true }),
      this.findEntitlementCatalogService.execute(),
    ]);
    return { success: true, message: 'تم جلب الباقات', plans: plans.map((plan) => toApiPlan(plan, catalog)), trialDays: TRIAL_DAYS };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('حالة الاشتراك — اللوحة بتتقفل للكل لو خلص')
  @Query(() => ApiPlatformSubscriptionResponse, {
    name: 'platformSubscription',
    description: 'حالة اشتراك المنصّة — قشرة اللوحة بتقرّر منها تعرض نافذة القفل ولا لأ',
  })
  async platformSubscription(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformSubscriptionResponse> {
    return { success: true, message: 'تم جلب الاشتراك', subscription: await this.subscriptionOf(platform, access) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('للعرض — أرقام على مستوى المنصّة مش بيانات طلاب')
  @Query(() => ApiPlatformEntitlementsResponse, {
    name: 'platformEntitlements',
    description: 'كل استحقاق بقيمته والمستعمَل منه — للعرض، والفحص الحقيقي في الحارس',
  })
  async platformEntitlements(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformEntitlementsResponse> {
    const billing = await this.resolvePlatformBillingService.execute(platform);
    const usage = await this.findPlatformUsageService.execute(String(platform._id), billing);
    return {
      success: true,
      message: 'تم جلب الاستحقاقات',
      subscription: await this.subscriptionOf(platform, access),
      entitlements: toApiUsage(usage, await this.findEntitlementCatalogService.execute()),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Query(() => ApiAtlasCreditsResponse, { name: 'atlasCredits', description: 'رصيد كريدت أطلس — حصّة الشهر والمشترى' })
  async atlasCredits(@CurrentPlatform() platform: PlatformDocument): Promise<ApiAtlasCreditsResponse> {
    const billing = await this.resolvePlatformBillingService.execute(platform);
    const status = await this.meterQuotaService.status(String(platform._id), billing, 'atlas_credits');
    return { success: true, message: 'تم جلب الرصيد', credits: { ...status, tokensPerCredit: ATLAS_TOKENS_PER_CREDIT } };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Query(() => ApiQuotaPacksResponse, { name: 'quotaPacks', description: 'حِزم إضافية للحصص الشهرية — بتتشترى من المحفظة' })
  async quotaPacks(): Promise<ApiQuotaPacksResponse> {
    const packs = await this.manageQuotaPacksService.findActive();
    return { success: true, message: 'تم جلب الحِزم', packs: packs.map(toApiQuotaPack) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Mutation(() => ApiBuyQuotaPackResponse, { name: 'buyQuotaPack', description: 'شراء حزمة من محفظة المالك — بتتضاف لرصيد المنصّة' })
  async buyQuotaPack(
    @Args('pack') pack: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiBuyQuotaPackResponse> {
    if (!access.isOwner) throw new ForbiddenException('الشراء لمالك المنصّة فقط');

    const result = await this.buyQuotaPackService.execute({
      platformId: String(platform._id),
      payerId: userId,
      packKey: pack,
      billing: await this.resolvePlatformBillingService.execute(platform),
    });
    return {
      success: true,
      message: 'تمّت إضافة الحزمة',
      entitlement: result.entitlement,
      added: result.added,
      extra: result.remaining,
      balanceMinor: result.balanceMinor,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @Query(() => ApiSubscriptionQuoteResponse, {
    name: 'quoteSubscription',
    description: 'هدفع كام وهيبدأ إمتى — نفس حساب `subscribe` بالظبط',
  })
  async quoteSubscription(
    @Args('input') input: ApiSubscribeInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiSubscriptionQuoteResponse> {
    if (!access.isOwner) throw new ForbiddenException('الاشتراك لمالك المنصّة فقط');
    const [{ quote }, wallet] = await Promise.all([
      this.subscribeService.quote(String(platform._id), input.plan, input.period, input.code),
      this.findOrCreateWalletService.execute(userId),
    ]);
    return { success: true, message: 'تم حساب المبلغ', quote: toApiQuote(quote, wallet.balanceMinor) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @BillingExempt()
  @Mutation(() => ApiSubscribeResponse, {
    name: 'subscribe',
    description: 'اشتراك أو ترقية من محفظة المالك — النزول بيتأجّل لنهاية الفترة',
  })
  async subscribe(
    @Args('input') input: ApiSubscribeInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiSubscribeResponse> {
    if (!access.isOwner) throw new ForbiddenException('الاشتراك لمالك المنصّة فقط');

    const result = await this.subscribeService.execute({
      platformId: String(platform._id),
      payerId: userId,
      planKey: input.plan,
      period: input.period,
      code: input.code,
    });
    const scheduled = result.quote.kind === QuoteKind.SCHEDULED;

    return {
      success: true,
      message: scheduled ? 'سيسري التغيير عند نهاية الفترة الحالية' : 'تم تفعيل الاشتراك',
      subscription: await this.subscriptionOf(platform, access),
      scheduled,
      balanceMinor: result.balanceMinor,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @BillingExempt()
  @Mutation(() => ApiPlatformSubscriptionResponse, {
    name: 'setSubscriptionAutoRenew',
    description: 'إيقاف التجديد بيلغي أي تغيير مأجّل، والاشتراك بيكمل لحد نهايته',
  })
  async setSubscriptionAutoRenew(
    @Args('enabled') enabled: boolean,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformSubscriptionResponse> {
    if (!access.isOwner) throw new ForbiddenException('تعديل الاشتراك لمالك المنصّة فقط');
    await this.subscribeService.setAutoRenew(String(platform._id), enabled);
    return {
      success: true,
      message: enabled ? 'تم تفعيل التجديد التلقائي' : 'تم إيقاف التجديد التلقائي',
      subscription: await this.subscriptionOf(platform, access),
    };
  }

  private async subscriptionOf(platform: PlatformDocument, access: ResolvedPlatformAccess) {
    const [billing, current] = await Promise.all([
      this.resolvePlatformBillingService.execute(platform),
      this.findCurrentSubscriptionService.execute(String(platform._id)),
    ]);
    return toApiSubscription(billing, access.isOwner, current);
  }
}
