import { BadRequestException, ForbiddenException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { configuredBillingGateways } from 'src/domains/billing/payments/gateways/billing-gateways';
import { CreateGatewayPaymentService, FindPaymentsService } from 'src/domains/billing/payments/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { safeAppReturnUrl } from 'src/domains/billing/payments/utils/return-path.util';
import { billingReturnUrl, billingWebhookUrl } from 'src/shared/utils/webhook-url.util';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import {
  ApiBillingGatewaysResponse,
  ApiBillingPaymentResponse,
  ApiBillingPaymentsResponse,
  ApiGatewayPaymentQuoteResponse,
  ApiStartGatewayPaymentInput,
  ApiStartGatewayPaymentResponse,
  toApiPayment,
} from './payments.models';

@Resolver()
export class PaymentsResolver {
  private readonly apiOrigin: string;
  private readonly mobileReturnSchemes: string[];

  constructor(
    config: ConfigService,
    private readonly createGatewayPaymentService: CreateGatewayPaymentService,
    private readonly findPaymentsService: FindPaymentsService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly findUserByIdService: FindUserByIdService,
  ) {
    this.apiOrigin = config.get<string>('publicApiOrigin') ?? '';
    this.mobileReturnSchemes = config.get<string[]>('mobileReturnSchemes') ?? [];
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiBillingGatewaysResponse, { name: 'billingGateways', description: 'بوابات الدفع الإلكتروني المتاحة للشحن والاشتراك' })
  billingGateways(): ApiBillingGatewaysResponse {
    return {
      success: true,
      message: 'تم جلب بوابات الدفع',
      gateways: configuredBillingGateways().map((gateway) => ({ key: gateway.key, name: gateway.name, methods: gateway.methods() })),
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiGatewayPaymentQuoteResponse, {
    name: 'gatewayPaymentQuote',
    description: 'المبلغ ورسوم الدفع الإلكتروني قبل فتح صفحة البوابة — نفس حساب startGatewayPayment',
  })
  async gatewayPaymentQuote(
    @Args('input') input: ApiStartGatewayPaymentInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiGatewayPaymentQuoteResponse> {
    await this.assertOwner(input, userId);
    const quote = await this.createGatewayPaymentService.quote({
      userId,
      gateway: input.gateway,
      amountMinor: input.amountMinor,
      intent: this.intentOf(input),
      pack: this.packOf(input),
    });
    return { success: true, message: 'تم حساب المبلغ', quote };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiStartGatewayPaymentResponse, {
    name: 'startGatewayPayment',
    description: 'رابط دفع بالبطاقة أو المحفظة — المبلغ بيدخل المحفظة، ومع intent الباقة بتتفعّل منه',
  })
  async startGatewayPayment(
    @Args('input') input: ApiStartGatewayPaymentInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStartGatewayPaymentResponse> {
    await this.assertOwner(input, userId);
    const user = await this.findUserByIdService.execute(userId);

    const payment = await this.createGatewayPaymentService.execute({
      userId,
      gateway: input.gateway,
      payer: { name: user?.fullname ?? '', email: user?.email ?? null, phone: user?.phone ?? null },
      amountMinor: input.amountMinor,
      intent: this.intentOf(input),
      pack: this.packOf(input),
      returnPath: input.returnPath,
      appReturnUrl: safeAppReturnUrl(input.appReturnUrl, this.mobileReturnSchemes),
      urls: {
        notification: (provider) => billingWebhookUrl(this.apiOrigin, provider),
        return: (provider) => billingReturnUrl(this.apiOrigin, provider),
      },
    });

    return { success: true, message: 'تم إنشاء رابط الدفع', payment: toApiPayment(payment), checkoutUrl: payment.checkoutUrl ?? '' };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiBillingPaymentsResponse, { name: 'myPayments', description: 'معاملاتي — الدفع الإلكتروني والتحويلات وتفعيلات الإدارة' })
  async myPayments(
    @CurrentUser('_id') userId: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
  ): Promise<ApiBillingPaymentsResponse> {
    const result = await this.findPaymentsService.mine(userId, page ?? 1, limit ?? 20);
    return { success: true, message: 'تم جلب المعاملات', payments: result.data.map((row) => toApiPayment(row)), total: result.total };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiBillingPaymentResponse, { name: 'myPayment', description: 'حالة دفعة — صفحة الرجوع من البوابة بتسأل لحد ما تبقى settled' })
  async myPayment(@Args('payment', { type: () => ID }) paymentId: string, @CurrentUser('_id') userId: string): Promise<ApiBillingPaymentResponse> {
    const payment = await this.findPaymentsService.mineById(userId, paymentId);
    return { success: true, message: 'تم جلب المعاملة', payment: payment ? toApiPayment(payment) : null };
  }

  private async assertOwner(input: ApiStartGatewayPaymentInput, userId: string): Promise<void> {
    if (input.intent && input.pack) throw new BadRequestException('يُرجى اختيار اشتراك أو حزمة، لا الاثنين معًا');
    const platformId = input.intent?.platform ?? input.pack?.platform;
    if (!platformId) return;
    const platform = await this.findPlatformByIdService.execute(platformId);
    if (String(platform.owner) !== userId) throw new ForbiddenException(input.pack ? 'الشراء لمالك المنصّة فقط' : 'الاشتراك لمالك المنصّة فقط');
  }

  private packOf(input: ApiStartGatewayPaymentInput) {
    return input.pack ? { platformId: input.pack.platform, key: input.pack.pack } : null;
  }

  private intentOf(input: ApiStartGatewayPaymentInput) {
    return input.intent
      ? { platformId: input.intent.platform, plan: input.intent.plan, period: input.intent.period, code: input.intent.code ?? null }
      : null;
  }
}
