import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { BadRequestException, NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { PAYMENT_PROOF_URL_TTL_SEC } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import {
  SendBillingEmailService,
  formatEgp,
} from 'src/domains/billing/emails/send-billing-email.service';
import {
  FindEntitlementCatalogService,
  FindPlatformUsageService,
  ManageEntitlementOverridesService,
  ResolvePlatformBillingService,
  UpdateEntitlementTextService,
} from 'src/domains/billing/entitlements/services';
import { ManageQuotaPacksService } from 'src/domains/billing/quota-packs/services';
import { FindPlansService, UpdatePlanService } from 'src/domains/billing/plans/services';
import { RecordAdminPaymentService } from 'src/domains/billing/payments/services';
import { FindTopUpRequestsService, ReviewTopUpRequestService } from 'src/domains/billing/top-ups/services';
import { ManageTransferMethodsService } from 'src/domains/billing/transfer-methods/services';
import { FindOrCreateWalletService, MoveWalletBalanceService } from 'src/domains/billing/wallets/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  AdminAdjustWalletInput,
  AdminAdjustWalletResponse,
  AdminBillingPlanResponse,
  AdminBillingPlansResponse,
  AdminGrantSubscriptionInput,
  AdminGrantSubscriptionResponse,
  AdminPlatformBillingResponse,
  AdminReviewTopUpInput,
  AdminReviewTopUpResponse,
  AdminSaveTransferMethodInput,
  AdminSetEntitlementOverrideInput,
  AdminTopUpRequest,
  AdminTopUpRequestsResponse,
  AdminTopUpUser,
  AdminTransferMethodResponse,
  AdminTransferMethodsResponse,
  AdminEntitlementTextResponse,
  AdminEntitlementTextsResponse,
  AdminQuotaPackResponse,
  AdminQuotaPacksResponse,
  AdminSaveQuotaPackInput,
  AdminUpdateBillingPlanInput,
  AdminUpdateEntitlementTextInput,
  toAdminPlan,
  toAdminTopUp,
  toAdminTransferMethod,
  toAdminUsage,
  toEntitlementValue,
} from './billing.models';

import { CountSubscribersByPlanService } from 'src/domains/billing/admin-billing/services';
import { AdminScope, TopUpStatus, WalletReason } from '@academyos/enums';

@Resolver()
export class AdminBillingResolver {
  constructor(
    private readonly findPlansService: FindPlansService,
    private readonly countSubscribersByPlanService: CountSubscribersByPlanService,
    private readonly updatePlanService: UpdatePlanService,
    private readonly manageQuotaPacksService: ManageQuotaPacksService,
    private readonly updateEntitlementTextService: UpdateEntitlementTextService,
    private readonly findEntitlementCatalogService: FindEntitlementCatalogService,
    private readonly recordAdminPaymentService: RecordAdminPaymentService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly findPlatformUsageService: FindPlatformUsageService,
    private readonly manageEntitlementOverridesService: ManageEntitlementOverridesService,
    private readonly manageTransferMethodsService: ManageTransferMethodsService,
    private readonly findTopUpRequestsService: FindTopUpRequestsService,
    private readonly reviewTopUpRequestService: ReviewTopUpRequestService,
    private readonly notifyService: NotifyService,
    private readonly findOrCreateWalletService: FindOrCreateWalletService,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly sendBillingEmailService: SendBillingEmailService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminBillingPlansResponse, { name: 'billingPlans', description: 'كل الباقات — التجربة والمخفية كمان' })
  async billingPlans(): Promise<AdminBillingPlansResponse> {
    const [plans, subscribers] = await Promise.all([this.findPlansService.execute(), this.countSubscribersByPlanService.execute()]);
    return {
      success: true,
      message: 'تم جلب الباقات',
      plans: plans.map((plan) => ({ ...toAdminPlan(plan), subscribers: subscribers.get(plan.key) ?? 0 })),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminBillingPlanResponse, {
    name: 'updateBillingPlan',
    description: 'الأسعار والقيم — بتسري على الاشتراكات الجديدة والتجديدات، والجاري شايل نسخته',
  })
  async updateBillingPlan(@Args('input') input: AdminUpdateBillingPlanInput): Promise<AdminBillingPlanResponse> {
    const plan = await this.updatePlanService.execute(input.key, {
      ...input,
      entitlements: input.entitlements?.map((row) => ({ key: row.key, value: toEntitlementValue(row) })),
    });
    return { success: true, message: 'تم حفظ الباقة', plan: toAdminPlan(plan) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminEntitlementTextsResponse, {
    name: 'entitlementTexts',
    description: 'أسماء الاستحقاقات وعناوين مجموعاتها المعروضة — عربي وإنجليزي',
  })
  async entitlementTexts(): Promise<AdminEntitlementTextsResponse> {
    const texts = await this.findEntitlementCatalogService.rows();
    return { success: true, message: 'تم جلب النصوص', texts };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminEntitlementTextResponse, {
    name: 'updateEntitlementText',
    description: 'تعديل الاسم المعروض لاستحقاق أو مجموعة — باللغتين',
  })
  async updateEntitlementText(@Args('input') input: AdminUpdateEntitlementTextInput): Promise<AdminEntitlementTextResponse> {
    const text = await this.updateEntitlementTextService.execute(input.scope, input.key, input.label);
    return { success: true, message: 'تم حفظ النص', text };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminQuotaPacksResponse, { name: 'quotaPacks', description: 'كل الحِزم — الموقوفة كمان' })
  async quotaPacks(): Promise<AdminQuotaPacksResponse> {
    return { success: true, message: 'تم جلب الحِزم', packs: await this.manageQuotaPacksService.findAll() };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminQuotaPackResponse, { name: 'saveQuotaPack', description: 'إنشاء حزمة أو تعديلها بمفتاحها — المباع قبل كده شايل نسخته' })
  async saveQuotaPack(@Args('input') input: AdminSaveQuotaPackInput): Promise<AdminQuotaPackResponse> {
    return { success: true, message: 'تم حفظ الحزمة', pack: await this.manageQuotaPacksService.save(input) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteQuotaPack' })
  async deleteQuotaPack(@Args('key') key: string): Promise<BaseResponse> {
    await this.manageQuotaPacksService.remove(key);
    return { success: true, message: 'تم حذف الحزمة' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminPlatformBillingResponse, { name: 'platformBilling', description: 'باقة منصّة، استخدامها، استثناءاتها، ورصيد مالكها' })
  async platformBilling(@Args('platform', { type: () => ID }) platformId: string): Promise<AdminPlatformBillingResponse> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    const id = String(platform._id);
    const billing = await this.resolvePlatformBillingService.execute(platform);
    const [usage, overrides, wallet] = await Promise.all([
      this.findPlatformUsageService.execute(id, billing),
      this.manageEntitlementOverridesService.find(id),
      this.findOrCreateWalletService.execute(String(platform.owner)),
    ]);

    return {
      success: true,
      message: 'تم جلب فوترة المنصّة',
      billing: {
        state: billing.state,
        active: billing.active,
        planKey: billing.planKey,
        startsAt: billing.startsAt,
        endsAt: billing.endsAt,
        ownerBalanceMinor: wallet.balanceMinor,
        entitlements: toAdminUsage(usage),
        overrides: overrides.map((row) => ({
          key: row.key,
          enabled: typeof row.value === 'boolean' ? row.value : null,
          limit: typeof row.value === 'number' ? row.value : null,
          reason: row.reason,
          expiresAt: row.expiresAt,
        })),
      },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminGrantSubscriptionResponse, {
    name: 'grantPlatformSubscription',
    description: 'بيبدّل الاشتراك الجاري باشتراك مدفوع يبدأ دلوقتي — من غير خصم، وبمعاملة دايمًا (مبلغ مستلَم أو مجّانًا بسبب)',
  })
  async grantPlatformSubscription(
    @Args('input') input: AdminGrantSubscriptionInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminGrantSubscriptionResponse> {
    const platform = await this.findPlatformByIdService.execute(input.platform);

    const { payment, subscription } = await this.recordAdminPaymentService.execute({
      platformId: String(platform._id),
      planKey: input.plan,
      period: input.period,
      adminId,
      payerId: platform.owner ? String(platform.owner) : null,
      method: input.method,
      amountMinor: input.amountMinor,
      reason: input.reason,
    });

    return {
      success: true,
      message: 'تم تفعيل الاشتراك',
      subscription: {
        _id: String(subscription._id),
        platform: String(subscription.platform),
        planKey: subscription.planSnapshot.key,
        period: subscription.period,
        startsAt: subscription.startsAt,
        endsAt: subscription.endsAt,
        payment: String(payment._id),
      },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'setEntitlementOverride', description: 'استثناء لمنصّة فوق باقتها — بيغلب الباقة طول ما هو ساري' })
  async setEntitlementOverride(
    @Args('input') input: AdminSetEntitlementOverrideInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<BaseResponse> {
    const platform = await this.findPlatformByIdService.execute(input.platform);
    await this.manageEntitlementOverridesService.set({
      platformId: String(platform._id),
      key: input.value.key,
      value: toEntitlementValue(input.value),
      reason: input.reason,
      expiresAt: input.expiresAt,
      adminId,
    });
    return { success: true, message: 'تم حفظ الاستثناء' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'removeEntitlementOverride' })
  async removeEntitlementOverride(
    @Args('platform', { type: () => ID }) platformId: string,
    @Args('key') key: string,
  ): Promise<BaseResponse> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    await this.manageEntitlementOverridesService.remove(String(platform._id), key);
    return { success: true, message: 'تم حذف الاستثناء' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminTransferMethodsResponse, { name: 'transferMethods' })
  async transferMethods(): Promise<AdminTransferMethodsResponse> {
    const methods = await this.manageTransferMethodsService.findAll();
    return { success: true, message: 'تم جلب وسائل التحويل', methods: methods.map(toAdminTransferMethod) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminTransferMethodResponse, { name: 'saveTransferMethod', description: 'رقم بيتعرض لأصحاب المنصّات يحوّلوا عليه' })
  async saveTransferMethod(@Args('input') input: AdminSaveTransferMethodInput): Promise<AdminTransferMethodResponse> {
    const method = await this.manageTransferMethodsService.save(input.method ?? null, {
      kind: input.kind,
      label: input.label,
      number: input.number,
      holderName: input.holderName,
      instructions: input.instructions,
      active: input.active ?? undefined,
      order: input.order ?? undefined,
    });
    return { success: true, message: 'تم حفظ وسيلة التحويل', method: toAdminTransferMethod(method) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteTransferMethod', description: 'الطلبات القديمة شايلة نسختها ومابتتأثّرش' })
  async deleteTransferMethod(@Args('method', { type: () => ID }) method: string): Promise<BaseResponse> {
    await this.manageTransferMethodsService.remove(method);
    return { success: true, message: 'تم حذف وسيلة التحويل' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminTopUpRequestsResponse, { name: 'topUpRequests', description: 'صفّ المراجعة — المعلّق الأقدم أولًا' })
  async topUpRequests(
    @Args('status', { type: () => TopUpStatus, nullable: true }) status: TopUpStatus | null,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
  ): Promise<AdminTopUpRequestsResponse> {
    const result = await this.findTopUpRequestsService.all(status, page ?? 1, limit ?? 20);
    const users = await this.usersOf(result.data.map((row) => String(row.user)));
    return {
      success: true,
      message: 'تم جلب الطلبات',
      requests: result.data.map((row) => toAdminTopUp(row, users.get(String(row.user)) ?? null)),
      total: result.total,
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminReviewTopUpResponse, {
    name: 'reviewTopUpRequest',
    description: 'موافقة بالمبلغ اللي وصل أو رفض بسبب — مرّة واحدة لكل طلب',
  })
  async reviewTopUpRequest(
    @Args('input') input: AdminReviewTopUpInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminReviewTopUpResponse> {
    const result = await this.reviewTopUpRequestService.execute({
      requestId: input.request,
      adminId,
      approve: input.approve,
      approvedMinor: input.approvedMinor,
      rejectReason: input.rejectReason,
    });
    const { request } = result;
    this.notifyService.accountTopUpReviewed(
      request.user,
      { _id: request._id, amountMinor: request.approvedMinor ?? request.amountMinor },
      request.status === TopUpStatus.APPROVED
        ? { approved: true, subscribed: Boolean(result.subscribed) }
        : { approved: false, reason: request.rejectReason ?? '' },
    );
    const users = await this.usersOf([String(request.user)]);
    const user = users.get(String(request.user)) ?? null;

    await this.sendBillingEmailService.execute(
      request.status === TopUpStatus.APPROVED
        ? {
            to: user?.email ?? '',
            subject: 'تمّت إضافة الرصيد إلى محفظتك',
            title: 'تمّ شحن محفظتك',
            lines: [
              `أُضيف ${formatEgp(request.approvedMinor ?? request.amountMinor)} إلى محفظتك.`,
              result.subscribed
                ? 'وتمّ تفعيل الباقة التي طلبتها على منصّتك.'
                : result.subscribeError
                  ? `لم نتمكّن من تفعيل الباقة المطلوبة: ${result.subscribeError} الرصيد محفوظ في محفظتك ويمكنك الاشتراك منه.`
                  : 'يمكنك الآن الاشتراك أو تجديد باقتك من المحفظة.',
            ],
            path: '/wallet',
            actionLabel: 'فتح المحفظة',
          }
        : {
            to: user?.email ?? '',
            subject: 'لم نتمكّن من قبول طلب الشحن',
            title: 'تعذّر قبول طلب الشحن',
            lines: [
              `راجعنا طلبك بشحن ${formatEgp(request.amountMinor)} ولم نتمكّن من قبوله.`,
              `السبب: ${request.rejectReason ?? ''}`,
              'يمكنك تصحيح البيانات وإرسال طلب جديد.',
            ],
            path: '/wallet',
            actionLabel: 'إرسال طلب جديد',
          },
    );

    return {
      success: true,
      message: request.status === TopUpStatus.APPROVED ? 'تمّت الموافقة وإضافة الرصيد' : 'تمّ رفض الطلب',
      request: toAdminTopUp(request, user),
      balanceMinor: result.balanceMinor,
      subscribed: Boolean(result.subscribed),
      subscribeError: result.subscribeError,
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminAdjustWalletResponse, {
    name: 'adjustWallet',
    description: 'إضافة أو خصم إداري — حركة ظاهرة للمستخدم بالملاحظة',
  })
  async adjustWallet(
    @Args('input') input: AdminAdjustWalletInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminAdjustWalletResponse> {
    if (input.amountMinor === 0) throw new BadRequestException('المبلغ لا يمكن أن يكون صفرًا');
    const user = await this.findUserByIdService.execute(input.user);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const move = {
      userId: String(user._id),
      amountMinor: Math.abs(input.amountMinor),
      note: input.note.trim(),
      actorId: adminId,
      idempotencyKey: `admin:${adminId}:${Date.now()}:${Math.round(Math.random() * 1e9)}`,
    };
    const result =
      input.amountMinor > 0
        ? await this.moveWalletBalanceService.credit({ ...move, reason: WalletReason.ADMIN_CREDIT })
        : await this.moveWalletBalanceService.debit({ ...move, reason: WalletReason.ADMIN_DEBIT });

    return { success: true, message: 'تم تعديل الرصيد', balanceMinor: result.balanceMinor };
  }

  private async usersOf(ids: string[]): Promise<Map<string, AdminTopUpUser>> {
    const unique = [...new Set(ids)];
    const rows = await Promise.all(unique.map((id) => this.findUserByIdService.execute(id)));
    const map = new Map<string, AdminTopUpUser>();
    rows.forEach((user, index) => {
      if (!user) return;
      map.set(unique[index], {
        _id: String(user._id),
        name: user.fullname,
        email: user.email ?? null,
        phone: (user as { phone?: string | null }).phone ?? null,
      });
    });
    return map;
  }
}

@Resolver(() => AdminTopUpRequest)
export class AdminTopUpProofField {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  @ResolveField(() => String, { nullable: true, description: 'صورة الإيصال — رابط موقّع عمره دقايق' })
  proofUrl(@Parent() request: AdminTopUpRequest): Promise<string> | null {
    if (!request.proof) return null;
    return this.awsS3Service.getPresignedGetUrl({ key: request.proof, expiresInSec: PAYMENT_PROOF_URL_TTL_SEC });
  }
}
