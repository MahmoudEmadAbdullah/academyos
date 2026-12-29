import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsBoolean, IsIn, IsInt, IsMongoId, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AFFILIATE_HOLD_DAYS_MAX, AFFILIATE_MIN_PAYOUT_MAX_MINOR, AFFILIATE_RATE_BPS_MAX, AFFILIATE_REASON_MAX } from 'src/shared/constants';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import {
  AFFILIATE_COMMISSION_STATES,
  AFFILIATE_PAYOUT_STATUSES,
  AFFILIATE_REFERRAL_FLAGS,
  AFFILIATE_REFERRAL_REVIEWS,
  AFFILIATE_STATUSES,
  AffiliatePayoutStatus,
  AffiliateStatus,
} from '@academyos/constants';

@ObjectType('AdminAffiliateIdentity')
export class AdminAffiliateIdentity {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('AdminAffiliateTotals')
export class AdminAffiliateTotals {
  @Field(() => Int) pendingMinor: number;
  @Field(() => Int) availableMinor: number;
  @Field(() => Int) onHoldMinor: number;
  @Field(() => Int) reservedMinor: number;
  @Field(() => Int) paidOutMinor: number;
  @Field(() => Int) reversedMinor: number;
  @Field(() => Int) earnedMinor: number;
}

@ObjectType('AdminAffiliate')
export class AdminAffiliate {
  @Field(() => ID) _id: string;
  @Field(() => AdminAffiliateIdentity, { nullable: true }) user: AdminAffiliateIdentity | null;
  @Field(() => String, { description: AFFILIATE_STATUSES.join(' · ') }) status: string;
  @Field(() => Int, { description: 'نقاط أساس — للإحالات الجديدة' }) rateBps: number;
  @Field(() => Int, { nullable: true, description: '`null` = قيمة البرنامج' }) holdDays: number | null;
  @Field(() => Int, { nullable: true, description: '`null` = قيمة البرنامج' }) minPayoutMinor: number | null;
  @Field(() => String, { nullable: true }) statusReason: string | null;
  @Field(() => Date, { nullable: true }) statusAt: Date | null;
  @Field(() => Date) termsAcceptedAt: Date;
  @Field(() => Int) signups: number;
  @Field(() => Int) converted: number;
  @Field(() => AdminAffiliateTotals) totals: AdminAffiliateTotals;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAffiliateCounts')
export class AdminAffiliateCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) active: number;
  @Field(() => Int) suspended: number;
  @Field(() => Int) closed: number;
}

@ObjectType('AdminAffiliatesResponse')
export class AdminAffiliatesResponse extends BaseResponse {
  @Field(() => [AdminAffiliate]) data: AdminAffiliate[];
  @Field(() => AdminAffiliateCounts) counts: AdminAffiliateCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminAffiliateCode')
export class AdminAffiliateCode {
  @Field(() => ID) _id: string;
  @Field(() => String) code: string;
  @Field(() => String, { nullable: true }) label: string | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAffiliateReferral')
export class AdminAffiliateReferral {
  @Field(() => ID) _id: string;
  @Field(() => AdminAffiliateIdentity, { nullable: true }) referred: AdminAffiliateIdentity | null;
  @Field(() => String) code: string;
  @Field(() => String) via: string;
  @Field(() => String, { description: AFFILIATE_REFERRAL_REVIEWS.join(' · ') }) review: string;
  @Field(() => [String], { description: AFFILIATE_REFERRAL_FLAGS.join(' · ') }) flags: string[];
  @Field(() => Int) rateBps: number;
  @Field(() => Int) holdDays: number;
  @Field(() => Date, { nullable: true }) convertedAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAffiliateCommission')
export class AdminAffiliateCommission {
  @Field(() => ID) _id: string;
  @Field(() => ID) referral: string;
  @Field(() => String) kind: string;
  @Field(() => String, { description: AFFILIATE_COMMISSION_STATES.join(' · ') }) state: string;
  @Field(() => Int, { description: 'مبلغ خصم الاشتراك' }) chargeMinor: number;
  @Field(() => Int, { description: 'الجزء المموّل كاش منه' }) baseMinor: number;
  @Field(() => Int) rateBps: number;
  @Field(() => Int) amountMinor: number;
  @Field(() => Date) holdUntil: Date;
  @Field(() => String, { nullable: true }) reverseReason: string | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAffiliatePayoutTarget')
export class AdminAffiliatePayoutTarget {
  @Field(() => String) method: string;
  @Field(() => String) holderName: string;
  @Field(() => String) phone: string;
}

@ObjectType('AdminAffiliatePayout')
export class AdminAffiliatePayout {
  @Field(() => ID) _id: string;
  @Field(() => ID) affiliate: string;
  @Field(() => AdminAffiliateIdentity, { nullable: true }) user: AdminAffiliateIdentity | null;
  @Field(() => String) kind: string;
  @Field(() => String, { description: AFFILIATE_PAYOUT_STATUSES.join(' · ') }) status: string;
  @Field(() => Int) amountMinor: number;
  @Field(() => AdminAffiliatePayoutTarget, { nullable: true }) target: AdminAffiliatePayoutTarget | null;
  @Field(() => String, { nullable: true }) reference: string | null;
  @Field(() => String, { nullable: true }) rejectReason: string | null;
  @Field(() => AdminAffiliateIdentity, { nullable: true, description: 'المشرف اللي حوّل أو رفض' }) handledBy: AdminAffiliateIdentity | null;
  @Field(() => Date, { nullable: true }) paidAt: Date | null;
  @Field(() => Date, { nullable: true }) rejectedAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAffiliateDetailResponse')
export class AdminAffiliateDetailResponse extends BaseResponse {
  @Field(() => AdminAffiliate) affiliate: AdminAffiliate;
  @Field(() => Int, { description: 'التعليق الساري — بتاعه أو البرنامج' }) effectiveHoldDays: number;
  @Field(() => Int) effectiveMinPayoutMinor: number;
  @Field(() => [AdminAffiliateCode]) codes: AdminAffiliateCode[];
  @Field(() => [AdminAffiliateReferral], { description: 'آخر ١٠٠' }) referrals: AdminAffiliateReferral[];
  @Field(() => [AdminAffiliateCommission], { description: 'آخر ١٠٠' }) commissions: AdminAffiliateCommission[];
  @Field(() => [AdminAffiliatePayout], { description: 'آخر ١٠٠' }) payouts: AdminAffiliatePayout[];
}

@ObjectType('AdminAffiliateReviewItem')
export class AdminAffiliateReviewItem {
  @Field(() => AdminAffiliateReferral) referral: AdminAffiliateReferral;
  @Field(() => ID) affiliate: string;
  @Field(() => AdminAffiliateIdentity, { nullable: true }) affiliateUser: AdminAffiliateIdentity | null;
  @Field(() => Int, { description: 'عمولات الإحالة دي المعلّقة على القرار' }) heldMinor: number;
}

@ObjectType('AdminAffiliateReviewsResponse')
export class AdminAffiliateReviewsResponse extends BaseResponse {
  @Field(() => [AdminAffiliateReviewItem]) data: AdminAffiliateReviewItem[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminAffiliatePayoutCounts')
export class AdminAffiliatePayoutCounts {
  @Field(() => Int) requested: number;
  @Field(() => Int) paid: number;
  @Field(() => Int) rejected: number;
  @Field(() => Int) cancelled: number;
}

@ObjectType('AdminAffiliatePayoutsResponse')
export class AdminAffiliatePayoutsResponse extends BaseResponse {
  @Field(() => [AdminAffiliatePayout]) data: AdminAffiliatePayout[];
  @Field(() => AdminAffiliatePayoutCounts) counts: AdminAffiliatePayoutCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminAffiliatePayoutResponse')
export class AdminAffiliatePayoutResponse extends BaseResponse {
  @Field(() => AdminAffiliatePayout) payout: AdminAffiliatePayout;
}

@ObjectType('AdminAffiliateProgram')
export class AdminAffiliateProgram {
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Int) rateBps: number;
  @Field(() => Int) holdDays: number;
  @Field(() => Int) minPayoutMinor: number;
  @Field(() => Int) cookieDays: number;
  @Field(() => Date, { nullable: true }) updatedAt: Date | null;
}

@ObjectType('AdminAffiliateProgramResponse')
export class AdminAffiliateProgramResponse extends BaseResponse {
  @Field(() => AdminAffiliateProgram) program: AdminAffiliateProgram;
}

@InputType('AdminFindAffiliatesInput')
export class AdminFindAffiliatesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: AFFILIATE_STATUSES.join(' · ') })
  @IsOptional() @IsIn([...AFFILIATE_STATUSES])
  status?: AffiliateStatus | null;

  @Field(() => String, { nullable: true, description: 'كود بالظبط، أو جزء من اسم المسوّق أو بريده أو هاتفه' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string | null;
}

@InputType('AdminSetAffiliateStatusInput')
export class AdminSetAffiliateStatusInput {
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => String, { description: AFFILIATE_STATUSES.join(' · ') }) @IsIn([...AFFILIATE_STATUSES]) status: AffiliateStatus;
  @Field(() => String, { description: 'للمشرفين بس' }) @IsString() @MaxLength(AFFILIATE_REASON_MAX) reason: string;
  @Field(() => Boolean, { nullable: true, description: 'مع closed: إلغاء العمولات اللي لسه ماتسحبتش' }) @IsOptional() @IsBoolean() forfeit?: boolean | null;
}

@InputType('AdminUpdateAffiliateTermsInput')
export class AdminUpdateAffiliateTermsInput {
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(AFFILIATE_RATE_BPS_MAX) rateBps?: number | null;
  @Field(() => Int, { nullable: true, description: '`null` = قيمة البرنامج' }) @IsOptional() @IsInt() @Min(0) @Max(AFFILIATE_HOLD_DAYS_MAX) holdDays?: number | null;
  @Field(() => Int, { nullable: true, description: '`null` = قيمة البرنامج' }) @IsOptional() @IsInt() @Min(100) @Max(AFFILIATE_MIN_PAYOUT_MAX_MINOR) minPayoutMinor?: number | null;
}

@InputType('AdminFindAffiliatePayoutsInput')
export class AdminFindAffiliatePayoutsInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: `${AFFILIATE_PAYOUT_STATUSES.join(' · ')} — الغايب = الكل من غير الملغي` })
  @IsOptional() @IsIn([...AFFILIATE_PAYOUT_STATUSES])
  status?: AffiliatePayoutStatus | null;
}

@InputType('AdminSaveAffiliateProgramInput')
export class AdminSaveAffiliateProgramInput {
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() enabled?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(AFFILIATE_RATE_BPS_MAX) rateBps?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(AFFILIATE_HOLD_DAYS_MAX) holdDays?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(100) @Max(AFFILIATE_MIN_PAYOUT_MAX_MINOR) minPayoutMinor?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(90) cookieDays?: number | null;
}
