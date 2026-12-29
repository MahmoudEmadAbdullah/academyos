import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  FindAffiliateDetailService,
  FindAffiliatesPageService,
  ManageAffiliateService,
  ReviewAffiliateReferralsService,
  SaveAffiliateProgramService,
  SettleAffiliatePayoutsService,
  type AffiliateIdentity,
} from 'src/domains/affiliates/admin-affiliates/services';
import type { AffiliateCommission } from 'src/domains/affiliates/affiliates/schemas/affiliate-commission.schema';
import type { AffiliatePayout } from 'src/domains/affiliates/affiliates/schemas/affiliate-payout.schema';
import type { AffiliateProgram } from 'src/domains/affiliates/affiliates/schemas/affiliate-program.schema';
import type { AffiliateReferral } from 'src/domains/affiliates/affiliates/schemas/affiliate-referral.schema';
import type { Affiliate } from 'src/domains/affiliates/affiliates/schemas/affiliate.schema';
import { FindAffiliateProgramService } from 'src/domains/affiliates/affiliates/services';
import type { CommissionTotals } from 'src/domains/affiliates/affiliates/utils/commission.util';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import {
  AdminAffiliate,
  AdminAffiliateCommission,
  AdminAffiliateDetailResponse,
  AdminAffiliateIdentity,
  AdminAffiliatePayout,
  AdminAffiliatePayoutResponse,
  AdminAffiliatePayoutsResponse,
  AdminAffiliateProgram,
  AdminAffiliateProgramResponse,
  AdminAffiliateReferral,
  AdminAffiliateReviewsResponse,
  AdminAffiliatesResponse,
  AdminAffiliateTotals,
  AdminFindAffiliatePayoutsInput,
  AdminFindAffiliatesInput,
  AdminSaveAffiliateProgramInput,
  AdminSetAffiliateStatusInput,
  AdminUpdateAffiliateTermsInput,
} from './affiliates.models';
import { AdminScope } from '@academyos/enums';

type Row<T> = T & { _id: unknown; createdAt?: Date; updatedAt?: Date };

const toIdentity = (row: AffiliateIdentity | null | undefined): AdminAffiliateIdentity | null =>
  row ? { _id: String(row._id), fullname: row.fullname ?? '', email: row.email ?? null, phone: row.phone ?? null } : null;

const toTotals = (totals: CommissionTotals): AdminAffiliateTotals => ({
  pendingMinor: totals.pending,
  availableMinor: totals.available,
  onHoldMinor: totals.on_hold,
  reservedMinor: totals.reserved,
  paidOutMinor: totals.paid_out,
  reversedMinor: totals.reversed,
  earnedMinor: totals.earned,
});

const toAffiliate = (
  row: Row<Affiliate>,
  user: AffiliateIdentity | null,
  extra: { signups: number; converted: number; totals: CommissionTotals },
): AdminAffiliate => ({
  _id: String(row._id),
  user: toIdentity(user),
  status: row.status,
  rateBps: row.rateBps,
  holdDays: row.holdDays ?? null,
  minPayoutMinor: row.minPayoutMinor ?? null,
  statusReason: row.statusReason ?? null,
  statusAt: row.statusAt ?? null,
  termsAcceptedAt: row.termsAcceptedAt,
  signups: extra.signups,
  converted: extra.converted,
  totals: toTotals(extra.totals),
  createdAt: row.createdAt ?? null,
});

const toReferral = (row: Row<AffiliateReferral>, referred: AffiliateIdentity | null, code: string): AdminAffiliateReferral => ({
  _id: String(row._id),
  referred: toIdentity(referred),
  code,
  via: row.via,
  review: row.review,
  flags: row.flags ?? [],
  rateBps: row.terms.rateBps,
  holdDays: row.terms.holdDays,
  convertedAt: row.convertedAt ?? null,
  createdAt: row.createdAt ?? null,
});

const toCommission = (row: Row<AffiliateCommission>, state: string): AdminAffiliateCommission => ({
  _id: String(row._id),
  referral: String(row.referral),
  kind: row.kind,
  state,
  chargeMinor: row.chargeMinor,
  baseMinor: row.baseMinor,
  rateBps: row.rateBps,
  amountMinor: row.amountMinor,
  holdUntil: row.holdUntil,
  reverseReason: row.reverseReason ?? null,
  createdAt: row.createdAt ?? null,
});

const toPayout = (row: Row<AffiliatePayout>, user: AffiliateIdentity | null, handledBy: AffiliateIdentity | null): AdminAffiliatePayout => ({
  _id: String(row._id),
  affiliate: String(row.affiliate),
  user: toIdentity(user),
  kind: row.kind,
  status: row.status,
  amountMinor: row.amountMinor,
  target: row.target ? { method: row.target.method, holderName: row.target.holderName, phone: row.target.phone } : null,
  reference: row.reference ?? null,
  rejectReason: row.rejectReason ?? null,
  handledBy: toIdentity(handledBy),
  paidAt: row.paidAt ?? null,
  rejectedAt: row.rejectedAt ?? null,
  createdAt: row.createdAt ?? null,
});

const toProgram = (row: Row<AffiliateProgram>): AdminAffiliateProgram => ({
  enabled: row.enabled,
  rateBps: row.rateBps,
  holdDays: row.holdDays,
  minPayoutMinor: row.minPayoutMinor,
  cookieDays: row.cookieDays,
  updatedAt: row.updatedAt ?? null,
});

@Resolver()
export class AdminAffiliatesResolver {
  constructor(
    private readonly findAffiliatesPageService: FindAffiliatesPageService,
    private readonly findAffiliateDetailService: FindAffiliateDetailService,
    private readonly manageAffiliateService: ManageAffiliateService,
    private readonly reviewAffiliateReferralsService: ReviewAffiliateReferralsService,
    private readonly settleAffiliatePayoutsService: SettleAffiliatePayoutsService,
    private readonly saveAffiliateProgramService: SaveAffiliateProgramService,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_READ)
  @Query(() => AdminAffiliatesResponse, { name: 'affiliates', description: 'المسوّقين بمجاميع دفترهم — بعدّاد لكل حالة' })
  async affiliates(
    @Args('input', { type: () => AdminFindAffiliatesInput, nullable: true }) input: AdminFindAffiliatesInput | null,
  ): Promise<AdminAffiliatesResponse> {
    const result = await this.findAffiliatesPageService.execute(input ?? {});
    return {
      success: true,
      message: 'تم جلب المسوّقين',
      counts: result.counts,
      pagination: result.pagination,
      data: result.data.map((row) => toAffiliate(row.affiliate as Row<Affiliate>, row.user, row)),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_READ)
  @Query(() => AdminAffiliateDetailResponse, { name: 'affiliate', description: 'مسوّق بإحالاته وإشاراتها ودفتره وطلباته' })
  async affiliate(@Args('id', { type: () => ID }) id: string): Promise<AdminAffiliateDetailResponse> {
    const result = await this.findAffiliateDetailService.execute(id);
    return {
      success: true,
      message: 'تم جلب المسوّق',
      affiliate: toAffiliate(result.affiliate as Row<Affiliate>, result.user, result),
      effectiveHoldDays: result.effective.holdDays,
      effectiveMinPayoutMinor: result.effective.minPayoutMinor,
      codes: result.codes.map((row) => ({ _id: String(row._id), code: row.code, label: row.label ?? null, active: row.active, createdAt: row.createdAt ?? null })),
      referrals: result.referrals.map((row) => toReferral(row.referral as Row<AffiliateReferral>, row.referred, row.code)),
      commissions: result.commissions.map((row) => toCommission(row.commission as Row<AffiliateCommission>, row.state)),
      payouts: result.payouts.map((row) => toPayout(row as Row<AffiliatePayout>, result.user, null)),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_WRITE)
  @Mutation(() => BaseResponse, { name: 'setAffiliateStatus', description: 'إيقاف · تفعيل · إنهاء (نهائي) — بسبب للمشرفين' })
  async setAffiliateStatus(@Args('input') input: AdminSetAffiliateStatusInput, @CurrentUser('_id') adminId: string): Promise<BaseResponse> {
    await this.manageAffiliateService.setStatus(input, String(adminId));
    return { success: true, message: 'تم تحديث حالة المسوّق' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_WRITE)
  @Mutation(() => BaseResponse, { name: 'updateAffiliateTerms', description: 'نسبة المسوّق وحدوده — للإحالات الجديدة بس' })
  async updateAffiliateTerms(@Args('input') input: AdminUpdateAffiliateTermsInput): Promise<BaseResponse> {
    await this.manageAffiliateService.updateTerms(input);
    return { success: true, message: 'تم تحديث شروط المسوّق' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_WRITE)
  @Mutation(() => BaseResponse, { name: 'reverseAffiliateCommission', description: 'إلغاء عمولة — والمسحوبة بتتصحّح بالسالب من الجاي' })
  async reverseAffiliateCommission(@Args('id', { type: () => ID }) id: string, @CurrentUser('_id') adminId: string): Promise<BaseResponse> {
    await this.manageAffiliateService.reverseCommission(id, String(adminId));
    return { success: true, message: 'تم إلغاء العمولة' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_READ)
  @Query(() => AdminAffiliateReviewsResponse, { name: 'affiliateReviews', description: 'إحالات قيد المراجعة — الأقدم أولًا، بالهويّتين والإشارات' })
  async affiliateReviews(
    @Args('input', { type: () => AdminPaginationInput, nullable: true }) input: AdminPaginationInput | null,
  ): Promise<AdminAffiliateReviewsResponse> {
    const result = await this.reviewAffiliateReferralsService.queue(input ?? {});
    return {
      success: true,
      message: 'تم جلب الإحالات',
      pagination: result.pagination,
      data: result.data.map((row) => ({
        referral: toReferral(row.referral as Row<AffiliateReferral>, row.referred, row.code),
        affiliate: String(row.referral.affiliate),
        affiliateUser: toIdentity(row.affiliateUser),
        heldMinor: row.heldMinor,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_WRITE)
  @Mutation(() => BaseResponse, { name: 'decideAffiliateReferral', description: 'clear = سليم (العمولات بتتفكّ) · rejected = تلاعب (بتتلغي)' })
  async decideAffiliateReferral(
    @Args('id', { type: () => ID }) id: string,
    @Args('decision', { type: () => String }) decision: string,
    @CurrentUser('_id') adminId: string,
  ): Promise<BaseResponse> {
    if (decision !== 'clear' && decision !== 'rejected') return { success: false, message: 'قرار غير معروف' };
    await this.reviewAffiliateReferralsService.decide(id, decision, String(adminId));
    return { success: true, message: 'تم حفظ قرار المراجعة' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_READ)
  @Query(() => AdminAffiliatePayoutsResponse, { name: 'affiliatePayoutsQueue', description: 'طلبات السحب — المفتوح الأقدم أولًا' })
  async affiliatePayoutsQueue(
    @Args('input', { type: () => AdminFindAffiliatePayoutsInput, nullable: true }) input: AdminFindAffiliatePayoutsInput | null,
  ): Promise<AdminAffiliatePayoutsResponse> {
    const result = await this.settleAffiliatePayoutsService.page(input ?? {});
    return {
      success: true,
      message: 'تم جلب طلبات السحب',
      counts: result.counts,
      pagination: result.pagination,
      data: result.data.map((row) => toPayout(row.payout as Row<AffiliatePayout>, row.user, row.handledBy)),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_PAYOUTS)
  @Mutation(() => AdminAffiliatePayoutResponse, { name: 'markAffiliatePayoutPaid', description: 'تم التحويل — رقم العملية إجباري' })
  async markAffiliatePayoutPaid(
    @Args('id', { type: () => ID }) id: string,
    @Args('reference', { type: () => String }) reference: string,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminAffiliatePayoutResponse> {
    const row = await this.settleAffiliatePayoutsService.markPaid(id, reference, String(adminId));
    return { success: true, message: 'تم تأكيد التحويل', payout: toPayout(row.toObject() as Row<AffiliatePayout>, null, null) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_PAYOUTS)
  @Mutation(() => AdminAffiliatePayoutResponse, { name: 'rejectAffiliatePayout', description: 'المبلغ بيرجع متاحًا، والسبب بيوصل للمسوّق' })
  async rejectAffiliatePayout(
    @Args('id', { type: () => ID }) id: string,
    @Args('reason', { type: () => String }) reason: string,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminAffiliatePayoutResponse> {
    const row = await this.settleAffiliatePayoutsService.reject(id, reason, String(adminId));
    return { success: true, message: 'تم رفض طلب السحب', payout: toPayout(row.toObject() as Row<AffiliatePayout>, null, null) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_READ)
  @Query(() => AdminAffiliateProgramResponse, { name: 'affiliateProgramSettings' })
  async affiliateProgramSettings(): Promise<AdminAffiliateProgramResponse> {
    const row = await this.findAffiliateProgramService.execute();
    return { success: true, message: 'تم جلب إعدادات البرنامج', program: toProgram(row.toObject() as Row<AffiliateProgram>) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.AFFILIATES_WRITE)
  @Mutation(() => AdminAffiliateProgramResponse, { name: 'saveAffiliateProgram', description: 'بتسري على الجديد بس — والأرقام مكتوبة في صفحة الشروط كمان' })
  async saveAffiliateProgram(@Args('input') input: AdminSaveAffiliateProgramInput, @CurrentUser('_id') adminId: string): Promise<AdminAffiliateProgramResponse> {
    const row = await this.saveAffiliateProgramService.execute(input, String(adminId));
    return { success: true, message: 'تم حفظ إعدادات البرنامج', program: toProgram(row.toObject() as Row<AffiliateProgram>) };
  }
}
