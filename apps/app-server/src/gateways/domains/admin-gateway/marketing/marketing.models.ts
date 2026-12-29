import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsIn, IsInt, IsMongoId, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CONVERSION_WINDOWS, MARKETING_COST_MAX_MINOR, MARKETING_LOG_PAGE_MAX } from 'src/shared/constants';
import {
  ATTRIBUTION_MODELS,
  MARKETING_CAMPAIGN_STATUSES,
  MARKETING_ITEM_STATUSES,
  MARKETING_LINK_STATUSES,
  MARKETING_SHELVES,
} from '@academyos/constants';

@ObjectType('AdminMarketingMetrics')
export class AdminMarketingMetrics {
  @Field(() => Int) clicks: number;
  @Field(() => Int, { description: 'زوّار مختلفين ضغطوا روابطنا' }) visitors: number;
  @Field(() => Int) signups: number;
  @Field(() => Int, { description: 'عملوا منصّة خلال النافذة' }) platforms: number;
  @Field(() => Int, { description: 'نشروا أول كورس خلال النافذة' }) activated: number;
  @Field(() => Int, { description: 'أول اشتراك مدفوع خلال النافذة' }) customers: number;
  @Field(() => Float) firstRevenueMinor: number;
  @Field(() => Float, { description: 'كل الدفعات بعد الأولى لحد النهارده' }) laterRevenueMinor: number;
  @Field(() => Int, { description: 'تسجيلات عدّت نافذتها كاملة' }) matured: number;
  @Field(() => Float) costMinor: number;
  @Field(() => Float, { nullable: true }) signupRate: number | null;
  @Field(() => Float, { nullable: true }) platformRate: number | null;
  @Field(() => Float, { nullable: true }) activationRate: number | null;
  @Field(() => Float, { nullable: true }) customerRate: number | null;
  @Field(() => Float, { nullable: true }) cplMinor: number | null;
  @Field(() => Float, { nullable: true }) cacMinor: number | null;
  @Field(() => Float, { nullable: true }) roas: number | null;
  @Field(() => Float, { nullable: true }) roasToDate: number | null;
  @Field(() => Boolean) lowSample: boolean;
  @Field(() => Float, { nullable: true }) maturity: number | null;
}

@ObjectType('AdminMarketingRow')
export class AdminMarketingRow {
  @Field(() => String, { description: 'معرّف أو قيمة — `none` = من غير، و`tag:<نصّ>` حملة غير مسجّلة' }) key: string;
  @Field(() => String, { nullable: true }) label: string | null;
  @Field(() => String, { nullable: true }) detail: string | null;
  @Field(() => Boolean) registered: boolean;
  @Field(() => AdminMarketingMetrics) metrics: AdminMarketingMetrics;
}

@ObjectType('AdminMarketingDimension')
export class AdminMarketingDimension {
  @Field(() => String) dimension: string;
  @Field(() => [AdminMarketingRow]) rows: AdminMarketingRow[];
  @Field(() => Boolean) truncated: boolean;
}

@ObjectType('AdminMarketingDay')
export class AdminMarketingDay {
  @Field(() => String) day: string;
  @Field(() => Int) signups: number;
  @Field(() => Int, { description: 'منهم جم من حملة' }) attributed: number;
  @Field(() => Int) customers: number;
}

@ObjectType('AdminMarketingJourneyTag')
export class AdminMarketingJourneyTag {
  @Field(() => String, { nullable: true }) source: string | null;
  @Field(() => String, { nullable: true }) campaign: string | null;
}

@ObjectType('AdminMarketingJourney')
export class AdminMarketingJourney {
  @Field(() => AdminMarketingJourneyTag) first: AdminMarketingJourneyTag;
  @Field(() => AdminMarketingJourneyTag) last: AdminMarketingJourneyTag;
  @Field(() => Int) signups: number;
  @Field(() => Int) customers: number;
}

@ObjectType('AdminMarketingReport')
export class AdminMarketingReport {
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => String) previousFrom: string;
  @Field(() => String) previousTo: string;
  @Field(() => Int) windowDays: number;
  @Field(() => String) model: string;
  @Field(() => AdminMarketingMetrics) totals: AdminMarketingMetrics;
  @Field(() => AdminMarketingMetrics) previous: AdminMarketingMetrics;
  @Field(() => [AdminMarketingDay]) daily: AdminMarketingDay[];
  @Field(() => [AdminMarketingDimension]) dimensions: AdminMarketingDimension[];
  @Field(() => [AdminMarketingJourney]) journeys: AdminMarketingJourney[];
  @Field(() => [String], { description: 'أبعاد بتتحسب بآخر حملة حتى في نموذج «أول حملة»' }) lastOnly: string[];
  @Field(() => Int) internalUsers: number;
}

@InputType('AdminMarketingReportInput')
export class AdminMarketingReportInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) from?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) to?: string | null;
  @Field(() => Int, { nullable: true, description: `نافذة التحويل: ${CONVERSION_WINDOWS.join(' · ')}` })
  @IsOptional() @IsInt() @IsIn([...CONVERSION_WINDOWS])
  windowDays?: number | null;
  @Field(() => String, { nullable: true, description: 'last · first' }) @IsOptional() @IsIn([...ATTRIBUTION_MODELS]) model?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() includeInternal?: boolean | null;
}

@ObjectType('AdminMarketingChange')
export class AdminMarketingChange {
  @Field(() => Date) at: Date;
  @Field(() => ID) by: string;
  @Field(() => String) field: string;
  @Field(() => String, { nullable: true }) from: string | null;
  @Field(() => String, { nullable: true }) to: string | null;
}

@ObjectType('AdminMarketingRef')
export class AdminMarketingRef {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) code: string;
}

@ObjectType('AdminMarketingCampaign')
export class AdminMarketingCampaign {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'utm_campaign — مابيتغيّرش' }) code: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) goal: string | null;
  @Field(() => String, { nullable: true }) startsOn: string | null;
  @Field(() => String, { nullable: true }) endsOn: string | null;
  @Field(() => Float, { nullable: true }) budgetMinor: number | null;
  @Field(() => String) status: string;
  @Field(() => Int) linksCount: number;
  @Field(() => AdminMarketingMetrics, { nullable: true }) metrics: AdminMarketingMetrics | null;
  @Field(() => [AdminMarketingChange]) history: AdminMarketingChange[];
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminMarketingItem')
export class AdminMarketingItem {
  @Field(() => ID) _id: string;
  @Field(() => String) shelf: string;
  @Field(() => String, { description: 'utm_content أو utm_term — مابيتغيّرش' }) code: string;
  @Field(() => String) name: string;
  @Field(() => String) kind: string;
  @Field(() => String, { nullable: true }) category: string | null;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true }) thumbnail: string | null;
  @Field(() => String) status: string;
  @Field(() => AdminMarketingMetrics, { nullable: true }) metrics: AdminMarketingMetrics | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminCampaignLink')
export class AdminCampaignLink {
  @Field(() => ID) _id: string;
  @Field(() => String) slug: string;
  @Field(() => String, { description: 'الرابط اللي بيتنسخ ويتنشر' }) shortUrl: string;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => AdminMarketingRef, { nullable: true }) campaign: AdminMarketingRef | null;
  @Field(() => String) source: string;
  @Field(() => String) medium: string;
  @Field(() => AdminMarketingRef, { nullable: true }) content: AdminMarketingRef | null;
  @Field(() => AdminMarketingRef, { nullable: true }) audience: AdminMarketingRef | null;
  @Field(() => String) destination: string;
  @Field(() => String) status: string;
  @Field(() => Date, { nullable: true }) expiresAt: Date | null;
  @Field(() => [String]) tags: string[];
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => AdminMarketingMetrics, { nullable: true }) metrics: AdminMarketingMetrics | null;
  @Field(() => [AdminMarketingChange]) history: AdminMarketingChange[];
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminCampaignCostOriginal')
export class AdminCampaignCostOriginal {
  @Field(() => Float) amount: number;
  @Field(() => String) currency: string;
  @Field(() => Float) rate: number;
}

@ObjectType('AdminCampaignCost')
export class AdminCampaignCost {
  @Field(() => ID) _id: string;
  @Field(() => ID) campaign: string;
  @Field(() => ID, { nullable: true }) link: string | null;
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => Float) amountMinor: number;
  @Field(() => AdminCampaignCostOriginal, { nullable: true }) original: AdminCampaignCostOriginal | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => ID) createdBy: string;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => Date, { nullable: true }) voidedAt: Date | null;
  @Field(() => ID, { nullable: true }) voidedBy: string | null;
}

@ObjectType('AdminMarketingCampaignDetail')
export class AdminMarketingCampaignDetail {
  @Field(() => AdminMarketingCampaign) campaign: AdminMarketingCampaign;
  @Field(() => AdminMarketingReport) report: AdminMarketingReport;
  @Field(() => [AdminCampaignLink]) links: AdminCampaignLink[];
  @Field(() => [AdminCampaignCost]) costs: AdminCampaignCost[];
}

@ObjectType('AdminMarketingTag')
export class AdminMarketingTag {
  @Field(() => String, { nullable: true }) source: string | null;
  @Field(() => String, { nullable: true }) medium: string | null;
  @Field(() => String, { nullable: true }) campaign: string | null;
  @Field(() => String, { nullable: true }) content: string | null;
  @Field(() => String, { nullable: true }) term: string | null;
}

@ObjectType('AdminMarketingPage')
export class AdminMarketingPage {
  @Field(() => String) kind: string;
  @Field(() => String) slug: string;
  @Field(() => String, { nullable: true }) cta: string | null;
}

@ObjectType('AdminMarketingPerson')
export class AdminMarketingPerson {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true, description: 'محتاج `users.read`' }) email: string | null;
  @Field(() => String, { nullable: true, description: 'محتاج `users.read`' }) phone: string | null;
}

@ObjectType('AdminMarketingSignup')
export class AdminMarketingSignup {
  @Field(() => AdminMarketingPerson, { nullable: true }) user: AdminMarketingPerson | null;
  @Field(() => Date) registeredAt: Date;
  @Field(() => String) method: string;
  @Field(() => String) client: string;
  @Field(() => AdminMarketingTag, { nullable: true }) last: AdminMarketingTag | null;
  @Field(() => AdminMarketingTag, { nullable: true }) first: AdminMarketingTag | null;
  @Field(() => AdminMarketingRef, { nullable: true }) campaign: AdminMarketingRef | null;
  @Field(() => AdminMarketingRef, { nullable: true }) firstCampaign: AdminMarketingRef | null;
  @Field(() => AdminMarketingRef, { nullable: true, description: 'الرابط — `code` = المسار' }) link: AdminMarketingRef | null;
  @Field(() => AdminMarketingRef, { nullable: true }) content: AdminMarketingRef | null;
  @Field(() => AdminMarketingRef, { nullable: true }) audience: AdminMarketingRef | null;
  @Field(() => String, { nullable: true }) landing: string | null;
  @Field(() => AdminMarketingPage, { nullable: true }) page: AdminMarketingPage | null;
  @Field(() => String, { nullable: true }) referrerHost: string | null;
  @Field(() => [String], { description: 'أسماء أرقام الإعلان اللي جت (fbclid …) — من غير القيم' }) adIds: string[];
  @Field(() => String, { nullable: true }) heardFrom: string | null;
  @Field(() => String, { nullable: true }) segment: string | null;
  @Field(() => String, { nullable: true }) students: string | null;
  @Field(() => String, { nullable: true }) subject: string | null;
  @Field(() => String, { nullable: true }) referral: string | null;
  @Field(() => Int) platforms: number;
  @Field(() => Date, { nullable: true }) firstPaidAt: Date | null;
  @Field(() => Float) cashMinor: number;
}

@ObjectType('AdminMarketingSignupsPage')
export class AdminMarketingSignupsPage {
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => [AdminMarketingSignup]) rows: AdminMarketingSignup[];
}

@InputType('AdminMarketingSignupsInput')
export class AdminMarketingSignupsInput extends AdminMarketingReportInput {
  @Field(() => String, { nullable: true, description: 'معرّف حملة · `tag:<نصّ>` · `none`' }) @IsOptional() @IsString() @MaxLength(140) campaign?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() link?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(120) source?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) heardFrom?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) segment?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() tracked?: boolean | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() paid?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(MARKETING_LOG_PAGE_MAX) limit?: number | null;
}

@ObjectType('AdminMarketingOptions')
export class AdminMarketingOptions {
  @Field(() => [String]) sources: string[];
  @Field(() => [String]) mediums: string[];
  @Field(() => [String]) heardFrom: string[];
  @Field(() => [String]) segments: string[];
  @Field(() => [String]) students: string[];
  @Field(() => [String]) contentKinds: string[];
  @Field(() => [String]) audienceKinds: string[];
  @Field(() => [Int]) windows: number[];
  @Field(() => Int) defaultWindow: number;
  @Field(() => Int) minSample: number;
  @Field(() => String, { description: 'بداية الرابط القصير — `<base>/<slug>`' }) shortUrlBase: string;
  @Field(() => [String], { description: 'الدومينات المسموحة كوجهة' }) linkHosts: string[];
}

@InputType('AdminMarketingCampaignInput')
export class AdminMarketingCampaignInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) name?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) goal?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) startsOn?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) endsOn?: string | null;
  @Field(() => Float, { nullable: true }) @IsOptional() @IsNumber() @Min(0) @Max(MARKETING_COST_MAX_MINOR) budgetMinor?: number | null;
  @Field(() => String, { nullable: true, description: 'التعديل بس' }) @IsOptional() @IsIn([...MARKETING_CAMPAIGN_STATUSES]) status?: string | null;
  @Field(() => String, { nullable: true, description: 'الإنشاء بس — الغايب بيتولّد' }) @IsOptional() @IsString() @MaxLength(24) code?: string | null;
}

@InputType('AdminMarketingItemInput')
export class AdminMarketingItemInput {
  @Field(() => String, { nullable: true, description: 'الإنشاء بس — content · audience' }) @IsOptional() @IsIn([...MARKETING_SHELVES]) shelf?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) name?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) kind?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) category?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) description?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(600) thumbnail?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...MARKETING_ITEM_STATUSES]) status?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(24) code?: string | null;
}

@InputType('AdminCreateCampaignLinkInput')
export class AdminCreateCampaignLinkInput {
  @Field(() => ID) @IsMongoId() campaign: string;
  @Field(() => String) @IsString() @MaxLength(40) source: string;
  @Field(() => String) @IsString() @MaxLength(40) medium: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() content?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() audience?: string | null;
  @Field(() => String) @IsString() @MaxLength(1000) destination: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) slug?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) title?: string | null;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() @Type(() => Date) expiresAt?: Date | null;
  @Field(() => [String], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) tags?: string[] | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) note?: string | null;
}

@InputType('AdminUpdateCampaignLinkInput')
export class AdminUpdateCampaignLinkInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) title?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) destination?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...MARKETING_LINK_STATUSES]) status?: string | null;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() @Type(() => Date) expiresAt?: Date | null;
  @Field(() => Boolean, { nullable: true, description: 'يشيل تاريخ الانتهاء' }) @IsOptional() @IsBoolean() clearExpiry?: boolean | null;
  @Field(() => [String], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) tags?: string[] | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) note?: string | null;
}

@InputType('AdminCampaignLinksInput')
export class AdminCampaignLinksInput extends AdminMarketingReportInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() campaign?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...MARKETING_LINK_STATUSES]) status?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) source?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(60) search?: string | null;
}

@InputType('AdminCampaignCostOriginalInput')
export class AdminCampaignCostOriginalInput {
  @Field(() => Float) @IsNumber() @Min(0) amount: number;
  @Field(() => String) @IsString() @MaxLength(3) currency: string;
  @Field(() => Float) @IsNumber() @Min(0) rate: number;
}

@InputType('AdminAddCampaignCostInput')
export class AdminAddCampaignCostInput {
  @Field(() => ID) @IsMongoId() campaign: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() link?: string | null;
  @Field(() => String) @IsString() @MaxLength(10) from: string;
  @Field(() => String) @IsString() @MaxLength(10) to: string;
  @Field(() => Float, { description: 'بالقروش بالجنيه' }) @IsNumber() @Min(1) @Max(MARKETING_COST_MAX_MINOR) amountMinor: number;
  @Field(() => AdminCampaignCostOriginalInput, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => AdminCampaignCostOriginalInput) original?: AdminCampaignCostOriginalInput | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) note?: string | null;
}

@ObjectType('AdminMarketingOptionsResponse')
export class AdminMarketingOptionsResponse extends BaseResponse {
  @Field(() => AdminMarketingOptions) data: AdminMarketingOptions;
}

@ObjectType('AdminMarketingReportResponse')
export class AdminMarketingReportResponse extends BaseResponse {
  @Field(() => AdminMarketingReport) data: AdminMarketingReport;
}

@ObjectType('AdminMarketingCampaignsResponse')
export class AdminMarketingCampaignsResponse extends BaseResponse {
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => [AdminMarketingCampaign]) data: AdminMarketingCampaign[];
}

@ObjectType('AdminMarketingCampaignResponse')
export class AdminMarketingCampaignResponse extends BaseResponse {
  @Field(() => AdminMarketingCampaign) data: AdminMarketingCampaign;
}

@ObjectType('AdminMarketingCampaignDetailResponse')
export class AdminMarketingCampaignDetailResponse extends BaseResponse {
  @Field(() => AdminMarketingCampaignDetail) data: AdminMarketingCampaignDetail;
}

@ObjectType('AdminMarketingItemsResponse')
export class AdminMarketingItemsResponse extends BaseResponse {
  @Field(() => [AdminMarketingItem]) data: AdminMarketingItem[];
}

@ObjectType('AdminMarketingItemResponse')
export class AdminMarketingItemResponse extends BaseResponse {
  @Field(() => AdminMarketingItem) data: AdminMarketingItem;
}

@ObjectType('AdminCampaignLinksResponse')
export class AdminCampaignLinksResponse extends BaseResponse {
  @Field(() => [AdminCampaignLink]) data: AdminCampaignLink[];
}

@ObjectType('AdminCampaignLinkResponse')
export class AdminCampaignLinkResponse extends BaseResponse {
  @Field(() => AdminCampaignLink) data: AdminCampaignLink;
}

@ObjectType('AdminCampaignCostResponse')
export class AdminCampaignCostResponse extends BaseResponse {
  @Field(() => AdminCampaignCost) data: AdminCampaignCost;
}

@ObjectType('AdminMarketingSignupsResponse')
export class AdminMarketingSignupsResponse extends BaseResponse {
  @Field(() => AdminMarketingSignupsPage) data: AdminMarketingSignupsPage;
}

@ObjectType('AdminUserMarketingResponse')
export class AdminUserMarketingResponse extends BaseResponse {
  @Field(() => AdminMarketingSignup, { nullable: true, description: '`null` = حساب قبل النظام أو من غير بيانات' }) data: AdminMarketingSignup | null;
}

@ObjectType('AdminSlugAvailableResponse')
export class AdminSlugAvailableResponse extends BaseResponse {
  @Field(() => Boolean) available: boolean;
}
