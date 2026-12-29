import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CreateUploadUrlService } from 'src/domains/cdn/storage/services';
import { SendBillingEmailService, formatEgp } from 'src/domains/billing/emails/send-billing-email.service';
import { ManageTransferMethodsService } from 'src/domains/billing/transfer-methods/services';
import { CreateTopUpRequestService, FindTopUpRequestsService } from 'src/domains/billing/top-ups/services';
import { FindOrCreateWalletService, FindWalletTransactionsService } from 'src/domains/billing/wallets/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import {
  ApiCreateTopUpProofUploadInput,
  ApiCreateTopUpRequestInput,
  ApiTopUpProofUploadResponse,
  ApiTopUpRequestResponse,
  ApiTopUpRequestsResponse,
  ApiTransferMethodsResponse,
  ApiWalletResponse,
  ApiWalletTransactionsResponse,
  toApiTopUp,
  toApiTransaction,
  toApiTransferMethod,
} from './billing.models';
import { UploadPurpose } from '@academyos/enums';

export const DEFAULT_CURRENCY_CODE = 'EGP';

@Resolver()
export class WalletResolver {
  constructor(
    private readonly findOrCreateWalletService: FindOrCreateWalletService,
    private readonly findWalletTransactionsService: FindWalletTransactionsService,
    private readonly manageTransferMethodsService: ManageTransferMethodsService,
    private readonly createTopUpRequestService: CreateTopUpRequestService,
    private readonly findTopUpRequestsService: FindTopUpRequestsService,
    private readonly createUploadUrlService: CreateUploadUrlService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly sendBillingEmailService: SendBillingEmailService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiWalletResponse, { name: 'myWallet', description: 'رصيدي عند أكاديمي أو إس — للاشتراكات بس' })
  async myWallet(@CurrentUser('_id') userId: string): Promise<ApiWalletResponse> {
    const wallet = await this.findOrCreateWalletService.execute(userId);
    return {
      success: true,
      message: 'تم جلب المحفظة',
      wallet: { balanceMinor: wallet.balanceMinor, currency: DEFAULT_CURRENCY_CODE },
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiWalletTransactionsResponse, { name: 'walletTransactions', description: 'سجلّ حركات محفظتي — الأحدث أولًا' })
  async walletTransactions(
    @CurrentUser('_id') userId: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
  ): Promise<ApiWalletTransactionsResponse> {
    const result = await this.findWalletTransactionsService.execute(userId, page ?? 1, limit ?? 20);
    return {
      success: true,
      message: 'تم جلب الحركات',
      transactions: result.data.map(toApiTransaction),
      total: result.total,
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiTransferMethodsResponse, { name: 'transferMethods', description: 'أرقام التحويل لأكاديمي أو إس — الفعّالة بس' })
  async transferMethods(): Promise<ApiTransferMethodsResponse> {
    const methods = await this.manageTransferMethodsService.findActive();
    return { success: true, message: 'تم جلب وسائل التحويل', methods: methods.map(toApiTransferMethod) };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiTopUpRequestsResponse, { name: 'myTopUpRequests', description: 'طلبات شحني وحالاتها' })
  async myTopUpRequests(@CurrentUser('_id') userId: string): Promise<ApiTopUpRequestsResponse> {
    const requests = await this.findTopUpRequestsService.mine(userId);
    return { success: true, message: 'تم جلب الطلبات', requests: requests.map(toApiTopUp) };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiTopUpProofUploadResponse, {
    name: 'createTopUpProofUpload',
    description: 'رابط رفع لصورة إيصال التحويل — تحت مجلد المستخدم نفسه',
  })
  async createTopUpProofUpload(
    @Args('input') input: ApiCreateTopUpProofUploadInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTopUpProofUploadResponse> {
    const upload = await this.createUploadUrlService.execute({
      purpose: UploadPurpose.TOPUP_PROOF,
      scope: { owner: userId },
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });
    return { success: true, message: 'ارفع الصورة ثم أرسل الطلب', uploadUrl: upload.uploadUrl, proofKey: upload.key };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiTopUpRequestResponse, {
    name: 'createTopUpRequest',
    description: 'بعد التحويل ورفع الإيصال — بيدخل صفّ مراجعة أكاديمي أو إس',
  })
  async createTopUpRequest(
    @Args('input') input: ApiCreateTopUpRequestInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTopUpRequestResponse> {
    const method = await this.manageTransferMethodsService.findActiveById(input.method);

    if (input.intent) {
      const platform = await this.findPlatformByIdService.execute(input.intent.platform);
      if (String(platform.owner) !== userId) throw new ForbiddenException('الاشتراك لمالك المنصّة فقط');
    }

    const request = await this.createTopUpRequestService.execute({
      userId,
      amountMinor: input.amountMinor,
      method: { id: String(method._id), kind: method.kind, label: method.label, number: method.number },
      senderNumber: input.senderNumber,
      reference: input.reference,
      proofKey: input.proofKey,
      intent: input.intent
        ? { platformId: input.intent.platform, plan: input.intent.plan, period: input.intent.period, code: input.intent.code ?? null }
        : null,
    });

    const user = await this.findUserByIdService.execute(userId);
    await this.sendBillingEmailService.execute({
      to: user?.email ?? '',
      subject: 'استلمنا طلب شحن محفظتك',
      title: 'طلب الشحن قيد المراجعة',
      lines: [
        `استلمنا طلبك بشحن ${formatEgp(request.amountMinor)} عبر «${method.label.ar}».`,
        'سيراجع فريقنا التحويل ويُضاف الرصيد إلى محفظتك فور التأكّد منه، وسنخبرك بالنتيجة.',
      ],
      path: '/wallet',
      actionLabel: 'متابعة الطلب',
    });

    return { success: true, message: 'تم إرسال طلب الشحن — سنراجعه قريبًا', request: toApiTopUp(request) };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiTopUpRequestResponse, { name: 'cancelTopUpRequest', description: 'سحب طلب لسه مااتراجعش' })
  async cancelTopUpRequest(
    @Args('request', { type: () => ID }) requestId: string,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTopUpRequestResponse> {
    const request = await this.findTopUpRequestsService.cancel(userId, requestId);
    return { success: true, message: 'تم سحب الطلب', request: toApiTopUp(request) };
  }
}
