import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AFFILIATE_CODE_LABEL_MAX, AFFILIATE_HOLDER_NAME_MAX, AFFILIATE_PAGE_MAX, AFFILIATE_REFERRAL_VIA, type AffiliateReferralVia } from 'src/shared/constants';
import {
  AFFILIATE_COMMISSION_STATES,
  AFFILIATE_PAYOUT_KINDS,
  AFFILIATE_PAYOUT_METHODS,
  AFFILIATE_PAYOUT_STATUSES,
  AFFILIATE_STATUSES,
  AffiliatePayoutKind,
  AffiliatePayoutMethod,
} from '@academyos/constants';

@ObjectType('ApiAffiliateProgram')
export class ApiAffiliateProgram {
  @Field(() => Boolean, { description: 'مقفول = مفيش انضمام ولا إسناد جديد' }) enabled: boolean;
  @Field(() => Int, { description: 'نقاط أساس — ١٥٠٠ = ١٥٪ من أول اشتراك مدفوع' }) rateBps: number;
  @Field(() => Int) holdDays: number;
  @Field(() => Int, { description: 'الحدّ الأدنى للسحب النقدي بالقروش' }) minPayoutMinor: number;
  @Field(() => Int, { description: 'عمر كوكي رابط الإحالة' }) cookieDays: number;
  @Field(() => Date, { nullable: true, description: '«آخر تحديث» صفحة الشروط (`legalPage(key: "affiliate")`)' }) termsUpdatedAt: Date | null;
}

@ObjectType('ApiAffiliateProgramResponse')
export class ApiAffiliateProgramResponse extends BaseResponse {
  @Field(() => ApiAffiliateProgram) program: ApiAffiliateProgram;
}

@ObjectType('ApiAffiliateMembership')
export class ApiAffiliateMembership {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: AFFILIATE_STATUSES.join(' · ') }) status: string;
  @Field(() => Int, { description: 'نسبته للإحالات الجديدة — نقاط أساس' }) rateBps: number;
  @Field(() => Int) holdDays: number;
  @Field(() => Int) minPayoutMinor: number;
  @Field(() => Date) termsAcceptedAt: Date;
  @Field(() => Boolean, { description: 'الشروط اتحدّثت بعد موافقته — الكتابة مقفولة لحد ما يوافق (`joinAffiliate`)' }) termsOutdated: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiAffiliateTotals')
export class ApiAffiliateTotals {
  @Field(() => Int, { description: 'في فترة التعليق' }) pendingMinor: number;
  @Field(() => Int, { description: 'متاح للسحب — ممكن يبقى سالب بعد تصحيح' }) availableMinor: number;
  @Field(() => Int, { description: 'قيد المراجعة' }) onHoldMinor: number;
  @Field(() => Int, { description: 'محجوز في طلب سحب مفتوح' }) reservedMinor: number;
  @Field(() => Int) paidOutMinor: number;
  @Field(() => Int, { description: 'كل اللي اتكسب ومااتعكسش' }) earnedMinor: number;
}

@ObjectType('ApiAffiliateCode')
export class ApiAffiliateCode {
  @Field(() => ID) _id: string;
  @Field(() => String) code: string;
  @Field(() => String, { nullable: true }) label: string | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int, { description: 'زيارات الرابط — مرّة لكل زائر في اليوم' }) clicks: number;
  @Field(() => Int) signups: number;
  @Field(() => Int, { description: 'اشتركوا بفلوس — كل واحد عمولة' }) converted: number;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiAffiliatePayoutTarget')
export class ApiAffiliatePayoutTarget {
  @Field(() => String, { description: AFFILIATE_PAYOUT_METHODS.join(' · ') }) method: string;
  @Field(() => String) holderName: string;
  @Field(() => String, { description: 'E.164' }) phone: string;
}

@ObjectType('ApiAffiliatePayout')
export class ApiAffiliatePayout {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: AFFILIATE_PAYOUT_KINDS.join(' · ') }) kind: string;
  @Field(() => String, { description: AFFILIATE_PAYOUT_STATUSES.join(' · ') }) status: string;
  @Field(() => Int) amountMinor: number;
  @Field(() => ApiAffiliatePayoutTarget, { nullable: true }) target: ApiAffiliatePayoutTarget | null;
  @Field(() => String, { nullable: true, description: 'رقم عملية التحويل' }) reference: string | null;
  @Field(() => String, { nullable: true }) rejectReason: string | null;
  @Field(() => Date, { nullable: true }) paidAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiAffiliateDashboardResponse')
export class ApiAffiliateDashboardResponse extends BaseResponse {
  @Field(() => ApiAffiliateProgram) program: ApiAffiliateProgram;
  @Field(() => ApiAffiliateMembership, { nullable: true, description: '`null` = مش منضمّ' }) affiliate: ApiAffiliateMembership | null;
  @Field(() => ApiAffiliateTotals, { nullable: true }) totals: ApiAffiliateTotals | null;
  @Field(() => [ApiAffiliateCode]) codes: ApiAffiliateCode[];
  @Field(() => ApiAffiliatePayout, { nullable: true }) openPayout: ApiAffiliatePayout | null;
  @Field(() => ApiAffiliatePayoutTarget, { nullable: true, description: 'آخر وسيلة سحب — لملء النموذج' }) lastPayoutTarget: ApiAffiliatePayoutTarget | null;
}

@ObjectType('ApiAffiliatePagination')
export class ApiAffiliatePagination {
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
  @Field(() => Int) totalItems: number;
  @Field(() => Int) totalPages: number;
  @Field(() => Boolean) hasNext: boolean;
  @Field(() => Boolean) hasPrev: boolean;
}

@ObjectType('ApiAffiliateReferral')
export class ApiAffiliateReferral {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'اسم مقصوص — «محمد أ.»' }) name: string;
  @Field(() => String) code: string;
  @Field(() => String, { description: AFFILIATE_REFERRAL_VIA.join(' · ') }) via: string;
  @Field(() => String, { description: 'registered · converted · review' }) status: string;
  @Field(() => Int, { description: 'عمولته — صفر لحد أول اشتراك مدفوع' }) commissionMinor: number;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => Date, { nullable: true }) convertedAt: Date | null;
}

@ObjectType('ApiAffiliateReferralsResponse')
export class ApiAffiliateReferralsResponse extends BaseResponse {
  @Field(() => [ApiAffiliateReferral]) data: ApiAffiliateReferral[];
  @Field(() => ApiAffiliatePagination) pagination: ApiAffiliatePagination;
}

@ObjectType('ApiAffiliateCommission')
export class ApiAffiliateCommission {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'earned · clawback (تصحيح سالب لعمولة اتسحبت واتلغت)' }) kind: string;
  @Field(() => String, { description: AFFILIATE_COMMISSION_STATES.join(' · ') }) state: string;
  @Field(() => String, { description: 'اسم المُحال مقصوص' }) name: string;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int) rateBps: number;
  @Field(() => Date) holdUntil: Date;
  @Field(() => String, { nullable: true, description: 'refund · fraud · admin' }) reverseReason: string | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiAffiliateCommissionsResponse')
export class ApiAffiliateCommissionsResponse extends BaseResponse {
  @Field(() => [ApiAffiliateCommission]) data: ApiAffiliateCommission[];
  @Field(() => ApiAffiliatePagination) pagination: ApiAffiliatePagination;
}

@ObjectType('ApiAffiliatePayoutsResponse')
export class ApiAffiliatePayoutsResponse extends BaseResponse {
  @Field(() => [ApiAffiliatePayout]) data: ApiAffiliatePayout[];
  @Field(() => ApiAffiliatePagination) pagination: ApiAffiliatePagination;
}

@ObjectType('ApiAffiliateCodeResponse')
export class ApiAffiliateCodeResponse extends BaseResponse {
  @Field(() => ApiAffiliateCode) code: ApiAffiliateCode;
}

@ObjectType('ApiAffiliatePayoutResponse')
export class ApiAffiliatePayoutResponse extends BaseResponse {
  @Field(() => ApiAffiliatePayout) payout: ApiAffiliatePayout;
}

@ObjectType('ApiAffiliateAnalyticsTotals')
export class ApiAffiliateAnalyticsTotals {
  @Field(() => Int, { description: 'زيارات الروابط — مرّة لكل زائر في اليوم' }) clicks: number;
  @Field(() => Int, { description: 'تسجيلات في الفترة' }) signups: number;
  @Field(() => Int, { description: 'من تسجيلات الفترة: اللي عندهم أول اشتراك مدفوع' }) subscribers: number;
  @Field(() => Int, { description: 'عمولات اتكسبت في الفترة ومااتلغتش' }) earnedMinor: number;
}

@ObjectType('ApiAffiliateAnalyticsSeries')
export class ApiAffiliateAnalyticsSeries {
  @Field(() => [String], { description: 'أيام الفترة YYYY-MM-DD بتوقيت القاهرة' }) days: string[];
  @Field(() => [Int]) clicks: number[];
  @Field(() => [Int]) signups: number[];
  @Field(() => [Int]) subscribers: number[];
  @Field(() => [Int]) earnedMinor: number[];
}

@ObjectType('ApiAffiliateCodePerformance')
export class ApiAffiliateCodePerformance {
  @Field(() => ID) _id: string;
  @Field(() => String) code: string;
  @Field(() => String, { nullable: true }) label: string | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) clicks: number;
  @Field(() => Int) signups: number;
  @Field(() => Int) subscribers: number;
  @Field(() => Int) earnedMinor: number;
}

@ObjectType('ApiAffiliatePayoutBreakdown')
export class ApiAffiliatePayoutBreakdown {
  @Field(() => String, { description: AFFILIATE_PAYOUT_STATUSES.join(' · ') }) status: string;
  @Field(() => Int) count: number;
  @Field(() => Int) amountMinor: number;
}

@ObjectType('ApiAffiliateAnalyticsResponse')
export class ApiAffiliateAnalyticsResponse extends BaseResponse {
  @Field(() => Boolean, { description: 'false = مش منضمّ — الباقي فاضي' }) joined: boolean;
  @Field(() => ApiAffiliateAnalyticsTotals, { nullable: true }) totals: ApiAffiliateAnalyticsTotals | null;
  @Field(() => ApiAffiliateAnalyticsTotals, { nullable: true, description: 'الفترة السابقة بنفس الطول' }) previous: ApiAffiliateAnalyticsTotals | null;
  @Field(() => ApiAffiliateAnalyticsSeries, { nullable: true }) series: ApiAffiliateAnalyticsSeries | null;
  @Field(() => Int) activeCodes: number;
  @Field(() => Int) totalCodes: number;
  @Field(() => [ApiAffiliateCodePerformance]) codes: ApiAffiliateCodePerformance[];
  @Field(() => [ApiAffiliatePayoutBreakdown], { description: 'على كل العمر — حالة مش نشاط فترة' }) payouts: ApiAffiliatePayoutBreakdown[];
}

@InputType('ApiAffiliateAnalyticsInput')
export class ApiAffiliateAnalyticsInput {
  @Field(() => String, { nullable: true, description: 'YYYY-MM-DD — الغايب = آخر ١٤ يومًا، والسقف ٩٢' }) @IsOptional() @IsString() @MaxLength(10) from?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) to?: string | null;
}

@InputType('ApiAffiliatePageInput')
export class ApiAffiliatePageInput {
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(AFFILIATE_PAGE_MAX) limit?: number | null;
}

@InputType('ApiCreateAffiliateCodeInput')
export class ApiCreateAffiliateCodeInput {
  @Field(() => String, { description: '٤–١٦ حرفًا إنجليزيًا أو رقمًا' }) @IsString() @MinLength(1) @MaxLength(40) code: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(AFFILIATE_CODE_LABEL_MAX) label?: string | null;
}

@InputType('ApiAffiliatePayoutTargetInput')
export class ApiAffiliatePayoutTargetInput {
  @Field(() => String, { description: AFFILIATE_PAYOUT_METHODS.join(' · ') }) @IsIn([...AFFILIATE_PAYOUT_METHODS]) method: AffiliatePayoutMethod;
  @Field(() => String) @IsString() @MaxLength(AFFILIATE_HOLDER_NAME_MAX) holderName: string;
  @Field(() => String, { description: 'رقم موبايل مصري' }) @IsString() @MinLength(6) @MaxLength(20) phone: string;
}

@InputType('ApiRequestAffiliatePayoutInput')
export class ApiRequestAffiliatePayoutInput {
  @Field(() => String, { description: 'cash = تحويل بمراجعة (حدّ أدنى) · wallet_credit = رصيد في المحفظة فورًا' })
  @IsIn([...AFFILIATE_PAYOUT_KINDS])
  kind: AffiliatePayoutKind;

  @Field(() => ApiAffiliatePayoutTargetInput, { nullable: true, description: 'مطلوبة مع cash' })
  @IsOptional() @ValidateNested() @Type(() => ApiAffiliatePayoutTargetInput)
  target?: ApiAffiliatePayoutTargetInput | null;
}

@InputType('ApiAffiliateReferralInput')
export class ApiAffiliateReferralInput {
  @Field(() => String) @IsString() @MaxLength(40) code: string;
  @Field(() => String, { description: AFFILIATE_REFERRAL_VIA.join(' · ') }) @IsIn([...AFFILIATE_REFERRAL_VIA]) via: AffiliateReferralVia;
}
