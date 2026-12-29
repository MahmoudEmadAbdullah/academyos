import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CreateAffiliateCodeService,
  FindAffiliateAnalyticsService,
  FindAffiliateDashboardService,
  FindAffiliateProgramService,
  FindAffiliateRecordsService,
  JoinAffiliateService,
  RecordAffiliateClickService,
  RequestAffiliatePayoutService,
  SetAffiliateCodeActiveService,
  type AffiliateCodeStats,
} from 'src/domains/affiliates/affiliates/services';
import type { AffiliatePayout } from 'src/domains/affiliates/affiliates/schemas/affiliate-payout.schema';
import type { AffiliateProgram } from 'src/domains/affiliates/affiliates/schemas/affiliate-program.schema';
import type { CommissionTotals } from 'src/domains/affiliates/affiliates/utils/commission.util';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentUser, GqlCtx } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiAffiliateAnalyticsInput,
  ApiAffiliateAnalyticsResponse,
  ApiAffiliateCodeResponse,
  ApiAffiliateCommissionsResponse,
  ApiAffiliateDashboardResponse,
  ApiAffiliatePageInput,
  ApiAffiliatePayout,
  ApiAffiliatePayoutResponse,
  ApiAffiliatePayoutsResponse,
  ApiAffiliateProgram,
  ApiAffiliateProgramResponse,
  ApiAffiliateReferralsResponse,
  ApiAffiliateTotals,
  ApiCreateAffiliateCodeInput,
  ApiRequestAffiliatePayoutInput,
} from './affiliates.models';

type Me = { _id: unknown };
const id = (user: Me) => String(user._id);

const toProgram = (program: AffiliateProgram, termsUpdatedAt: Date | null): ApiAffiliateProgram => ({
  enabled: program.enabled,
  rateBps: program.rateBps,
  holdDays: program.holdDays,
  minPayoutMinor: program.minPayoutMinor,
  cookieDays: program.cookieDays,
  termsUpdatedAt,
});

const toTotals = (totals: CommissionTotals): ApiAffiliateTotals => ({
  pendingMinor: totals.pending,
  availableMinor: totals.available,
  onHoldMinor: totals.on_hold,
  reservedMinor: totals.reserved,
  paidOutMinor: totals.paid_out,
  earnedMinor: totals.earned,
});

const toCode = (row: AffiliateCodeStats | { _id: unknown; code: string; label?: string | null; active: boolean; createdAt?: Date }) => ({
  _id: String(row._id),
  code: row.code,
  label: row.label ?? null,
  active: row.active,
  clicks: 'clicks' in row ? row.clicks : 0,
  signups: 'signups' in row ? row.signups : 0,
  converted: 'converted' in row ? row.converted : 0,
  createdAt: row.createdAt ?? null,
});

type PayoutRow = AffiliatePayout & { _id: unknown; createdAt?: Date };
const toPayout = (row: PayoutRow): ApiAffiliatePayout => ({
  _id: String(row._id),
  kind: row.kind,
  status: row.status,
  amountMinor: row.amountMinor,
  target: row.target ? { method: row.target.method, holderName: row.target.holderName, phone: row.target.phone } : null,
  reference: row.reference ?? null,
  rejectReason: row.rejectReason ?? null,
  paidAt: row.paidAt ?? null,
  createdAt: row.createdAt ?? null,
});

@Resolver()
export class AffiliatesResolver {
  constructor(
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
    private readonly findAffiliateDashboardService: FindAffiliateDashboardService,
    private readonly findAffiliateAnalyticsService: FindAffiliateAnalyticsService,
    private readonly findAffiliateRecordsService: FindAffiliateRecordsService,
    private readonly joinAffiliateService: JoinAffiliateService,
    private readonly createAffiliateCodeService: CreateAffiliateCodeService,
    private readonly setAffiliateCodeActiveService: SetAffiliateCodeActiveService,
    private readonly requestAffiliatePayoutService: RequestAffiliatePayoutService,
    private readonly recordAffiliateClickService: RecordAffiliateClickService,
  ) {}

  @Query(() => ApiAffiliateProgramResponse, { name: 'affiliateProgram', description: 'أرقام البرنامج — عامّ لصفحة الهبوط' })
  async affiliateProgram(): Promise<ApiAffiliateProgramResponse> {
    const [program, termsUpdatedAt] = await Promise.all([this.findAffiliateProgramService.execute(), this.findAffiliateProgramService.termsUpdatedAt()]);
    return { success: true, message: 'تم جلب البرنامج', program: toProgram(program, termsUpdatedAt) };
  }

  @Mutation(() => BaseResponse, { name: 'trackAffiliateClick', description: 'زيارة رابط إحالة — عامّ، وردّه واحد دايمًا' })
  async trackAffiliateClick(
    @Args('code', { type: () => String }) code: string,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<BaseResponse> {
    await this.recordAffiliateClickService.execute(String(code ?? '').slice(0, 40), ctx.fingerprint.ip ?? null);
    return { success: true, message: 'تم' };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiAffiliateDashboardResponse, { name: 'myAffiliate', description: 'عضويتي ومجاميعي وأكوادي وطلبي المفتوح — والبرنامج لغير المنضمّ' })
  async myAffiliate(@CurrentUser() user: Me): Promise<ApiAffiliateDashboardResponse> {
    const result = await this.findAffiliateDashboardService.execute(id(user));
    const affiliate = result.affiliate;
    return {
      success: true,
      message: 'تم جلب البرنامج',
      program: toProgram(result.program, result.termsUpdatedAt),
      affiliate: affiliate
        ? {
            _id: String(affiliate._id),
            status: affiliate.status,
            rateBps: affiliate.rateBps,
            holdDays: result.holdDays,
            minPayoutMinor: result.minPayoutMinor,
            termsAcceptedAt: affiliate.termsAcceptedAt,
            termsOutdated: result.termsOutdated,
            createdAt: affiliate.createdAt ?? null,
          }
        : null,
      totals: result.totals ? toTotals(result.totals) : null,
      codes: result.codes.map(toCode),
      openPayout: result.openPayout ? toPayout(result.openPayout as PayoutRow) : null,
      lastPayoutTarget: affiliate?.payoutTarget
        ? { method: affiliate.payoutTarget.method, holderName: affiliate.payoutTarget.holderName, phone: affiliate.payoutTarget.phone }
        : null,
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiAffiliateAnalyticsResponse, { name: 'affiliateAnalytics', description: 'أداء الروابط والأكواد لفترة، بالفترة السابقة للمقارنة' })
  async affiliateAnalytics(
    @CurrentUser() user: Me,
    @Args('input', { type: () => ApiAffiliateAnalyticsInput, nullable: true }) input: ApiAffiliateAnalyticsInput | null,
  ): Promise<ApiAffiliateAnalyticsResponse> {
    const result = await this.findAffiliateAnalyticsService.execute(id(user), input?.from ?? null, input?.to ?? null);
    if (!result) {
      return { success: true, message: 'لم تنضمّ إلى البرنامج بعد', joined: false, totals: null, previous: null, series: null, activeCodes: 0, totalCodes: 0, codes: [], payouts: [] };
    }
    return {
      success: true,
      message: 'تم جلب التحليلات',
      joined: true,
      totals: result.totals,
      previous: result.previous,
      series: result.series,
      activeCodes: result.activeCodes,
      totalCodes: result.totalCodes,
      codes: result.codes.map((row) => ({ ...row, _id: String(row._id) })),
      payouts: result.payouts,
    };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => BaseResponse, { name: 'joinAffiliate', description: 'الانضمام = الموافقة على الشروط. للمنضمّ: موافقة على النسخة الجديدة' })
  async joinAffiliate(@CurrentUser() user: Me): Promise<BaseResponse> {
    await this.joinAffiliateService.execute(id(user));
    return { success: true, message: 'تم الانضمام إلى برنامج التسويق بالعمولة' };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAffiliateCodeResponse, { name: 'createAffiliateCode' })
  async createAffiliateCode(@CurrentUser() user: Me, @Args('input') input: ApiCreateAffiliateCodeInput): Promise<ApiAffiliateCodeResponse> {
    const row = await this.createAffiliateCodeService.execute(id(user), input);
    return { success: true, message: 'تم إنشاء الكود', code: toCode(row) };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAffiliateCodeResponse, { name: 'setAffiliateCodeActive', description: 'الكود مابيتمسحش — بيتقفل' })
  async setAffiliateCodeActive(
    @CurrentUser() user: Me,
    @Args('id', { type: () => ID }) codeId: string,
    @Args('active', { type: () => Boolean }) active: boolean,
  ): Promise<ApiAffiliateCodeResponse> {
    const row = await this.setAffiliateCodeActiveService.execute(id(user), codeId, active);
    return { success: true, message: active ? 'تم تفعيل الكود' : 'تم إيقاف الكود', code: toCode(row) };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiAffiliateReferralsResponse, { name: 'affiliateReferrals', description: 'من أحلتهم — اسم مقصوص وحالة وعمولة، من غير بيانات تواصل' })
  async affiliateReferrals(
    @CurrentUser() user: Me,
    @Args('input', { type: () => ApiAffiliatePageInput, nullable: true }) input: ApiAffiliatePageInput | null,
  ): Promise<ApiAffiliateReferralsResponse> {
    const result = await this.findAffiliateRecordsService.referrals(id(user), input ?? {});
    return {
      success: true,
      message: 'تم جلب الإحالات',
      pagination: result.pagination,
      data: result.data.map((row) => ({ ...row, _id: String(row._id) })),
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiAffiliateCommissionsResponse, { name: 'affiliateCommissions', description: 'الدفتر — الحالة محسوبة من التاريخ' })
  async affiliateCommissions(
    @CurrentUser() user: Me,
    @Args('input', { type: () => ApiAffiliatePageInput, nullable: true }) input: ApiAffiliatePageInput | null,
  ): Promise<ApiAffiliateCommissionsResponse> {
    const result = await this.findAffiliateRecordsService.commissions(id(user), input ?? {});
    return {
      success: true,
      message: 'تم جلب العمولات',
      pagination: result.pagination,
      data: result.data.map((row) => ({ ...row, _id: String(row._id) })),
    };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiAffiliatePayoutsResponse, { name: 'affiliatePayouts' })
  async affiliatePayouts(
    @CurrentUser() user: Me,
    @Args('input', { type: () => ApiAffiliatePageInput, nullable: true }) input: ApiAffiliatePageInput | null,
  ): Promise<ApiAffiliatePayoutsResponse> {
    const result = await this.findAffiliateRecordsService.payouts(id(user), input ?? {});
    return { success: true, message: 'تم جلب طلبات السحب', pagination: result.pagination, data: result.data.map((row) => toPayout(row as PayoutRow)) };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAffiliatePayoutResponse, {
    name: 'requestAffiliatePayout',
    description: 'cash = طلب بمراجعة على المتاح كله · wallet_credit = رصيد في المحفظة فورًا. رفض الحدّ بكود AFFILIATE_BELOW_MINIMUM',
  })
  async requestAffiliatePayout(@CurrentUser() user: Me, @Args('input') input: ApiRequestAffiliatePayoutInput): Promise<ApiAffiliatePayoutResponse> {
    const row = await this.requestAffiliatePayoutService.execute(id(user), input);
    const message = row.kind === 'cash' ? 'تم إرسال طلب السحب' : 'تمت إضافة أرباحك إلى رصيد محفظتك';
    return { success: true, message, payout: toPayout(row.toObject() as PayoutRow) };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => BaseResponse, { name: 'cancelAffiliatePayout', description: 'طلب لسه مفتوح — المبلغ بيرجع متاح' })
  async cancelAffiliatePayout(@CurrentUser() user: Me, @Args('id', { type: () => ID }) payoutId: string): Promise<BaseResponse> {
    await this.requestAffiliatePayoutService.cancelByUser(id(user), payoutId);
    return { success: true, message: 'تم إلغاء طلب السحب' };
  }
}
