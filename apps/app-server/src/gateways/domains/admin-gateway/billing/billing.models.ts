import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import 'src/gateways/shared/graphql/billing-enums';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ENTITLEMENTS, ENTITLEMENT_KEYS, EntitlementDefinition, EntitlementValue, EntitlementValues, PAYMENT_REASON_MAX, TOPUP_MAX_MINOR } from 'src/shared/constants';
import { EntitlementUsage } from 'src/domains/billing/entitlements/services';
import { PlanDocument } from 'src/domains/billing/plans/schemas/plan.schema';
import { TopUpRequestDocument } from 'src/domains/billing/top-ups/schemas/top-up-request.schema';
import { TransferMethodDocument } from 'src/domains/billing/transfer-methods/schemas/transfer-method.schema';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  EntitlementKind,
  EntitlementTextScope,
  PaymentMethod,
  PlanKind,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus,
  TransferMethodKind,
} from '@academyos/enums';

@ObjectType('AdminLocalizedText')
export class AdminLocalizedText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@InputType('AdminLocalizedTextInput')
export class AdminLocalizedTextInput {
  @Field(() => String) @IsString() @MaxLength(400) ar: string;
  @Field(() => String) @IsString() @MaxLength(400) en: string;
}

@ObjectType('AdminEntitlement')
export class AdminEntitlement {
  @Field(() => String) key: string;
  @Field(() => EntitlementKind) kind: EntitlementKind;
  @Field(() => String) group: string;
  @Field(() => AdminLocalizedText) label: AdminLocalizedText;
  @Field(() => String, { nullable: true }) unit: string | null;
  @Field(() => Boolean, { nullable: true }) enabled: boolean | null;
  @Field(() => Int, { nullable: true, description: '-1 = من غير حدّ' }) limit: number | null;
  @Field(() => Int, { nullable: true }) used: number | null;
}

@InputType('AdminEntitlementValueInput')
export class AdminEntitlementValueInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(60)
  key: string;

  @Field(() => Boolean, { nullable: true, description: 'للميزة' }) @IsOptional() @IsBoolean()
  enabled?: boolean | null;

  @Field(() => Int, { nullable: true, description: 'للحدّ والحصّة — -1 من غير حدّ' }) @IsOptional() @IsInt() @Min(-1)
  limit?: number | null;
}

@ObjectType('AdminPlanPrices')
export class AdminPlanPrices {
  @Field(() => Int) monthly: number;
  @Field(() => Int) quarterly: number;
  @Field(() => Int) yearly: number;
}

@InputType('AdminPlanPricesInput')
export class AdminPlanPricesInput {
  @Field(() => Int) @IsInt() @Min(1) monthly: number;
  @Field(() => Int) @IsInt() @Min(1) quarterly: number;
  @Field(() => Int) @IsInt() @Min(1) yearly: number;
}

@ObjectType('AdminBillingPlan')
export class AdminBillingPlan {
  @Field(() => String) key: string;
  @Field(() => PlanKind) kind: PlanKind;
  @Field(() => AdminLocalizedText) name: AdminLocalizedText;
  @Field(() => AdminLocalizedText) description: AdminLocalizedText;
  @Field(() => AdminPlanPrices, { nullable: true }) prices: AdminPlanPrices | null;
  @Field(() => Boolean) recommended: boolean;
  @Field(() => Boolean) visible: boolean;
  @Field(() => Int) order: number;
  @Field(() => [AdminLocalizedText], { description: 'نقاط البطاقة المعروضة' }) features: AdminLocalizedText[];
  @Field(() => [AdminEntitlement]) entitlements: AdminEntitlement[];
  @Field(() => Int, { nullable: true, description: 'منصّات اشتراكها ساري على الباقة دي دلوقتي — في قايمة الباقات بس' })
  subscribers?: number | null;
}

@ObjectType('AdminBillingPlansResponse')
export class AdminBillingPlansResponse extends BaseResponse {
  @Field(() => [AdminBillingPlan]) plans: AdminBillingPlan[];
}

@ObjectType('AdminBillingPlanResponse')
export class AdminBillingPlanResponse extends BaseResponse {
  @Field(() => AdminBillingPlan) plan: AdminBillingPlan;
}

@InputType('AdminUpdateBillingPlanInput')
export class AdminUpdateBillingPlanInput {
  @Field(() => String, { description: 'مفتاح الباقة' }) @IsString() @IsNotEmpty() @MaxLength(40)
  key: string;

  @Field(() => AdminLocalizedTextInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => AdminLocalizedTextInput)
  name?: AdminLocalizedTextInput | null;

  @Field(() => AdminLocalizedTextInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => AdminLocalizedTextInput)
  description?: AdminLocalizedTextInput | null;

  @Field(() => [AdminLocalizedTextInput], { nullable: true, description: 'نقاط البطاقة — القايمة كلها بتتبدّل، وكل نقطة باللغتين' })
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => AdminLocalizedTextInput)
  features?: AdminLocalizedTextInput[] | null;

  @Field(() => AdminPlanPricesInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => AdminPlanPricesInput)
  prices?: AdminPlanPricesInput | null;

  @Field(() => [AdminEntitlementValueInput], { nullable: true, description: 'المذكور بس بيتغيّر' })
  @IsOptional() @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => AdminEntitlementValueInput)
  entitlements?: AdminEntitlementValueInput[] | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() recommended?: boolean | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() visible?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
}

@InputType('AdminCreateBillingPlanInput')
export class AdminCreateBillingPlanInput {
  @Field(() => String, { description: 'مفتاح ثابت: حروف صغيرة وأرقام وشرطات — مابيتغيّرش بعد الإنشاء' })
  @IsString() @IsNotEmpty() @MaxLength(40)
  key: string;

  @Field(() => AdminLocalizedTextInput) @ValidateNested() @Type(() => AdminLocalizedTextInput)
  name: AdminLocalizedTextInput;

  @Field(() => AdminLocalizedTextInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => AdminLocalizedTextInput)
  description?: AdminLocalizedTextInput | null;

  @Field(() => AdminPlanPricesInput) @ValidateNested() @Type(() => AdminPlanPricesInput)
  prices: AdminPlanPricesInput;

  @Field(() => String, { description: 'مفتاح باقة موجودة تتنسخ منها الاستحقاقات ونقاط البطاقة' })
  @IsString() @IsNotEmpty() @MaxLength(40)
  copyFrom: string;
}

registerEnumType(EntitlementTextScope, { name: 'EntitlementTextScope', description: 'اسم استحقاق أو عنوان مجموعة' });

@ObjectType('AdminEntitlementText')
export class AdminEntitlementText {
  @Field(() => EntitlementTextScope) scope: EntitlementTextScope;
  @Field(() => String) key: string;
  @Field(() => AdminLocalizedText) label: AdminLocalizedText;
  @Field(() => Int) order: number;
}

@ObjectType('AdminEntitlementTextsResponse')
export class AdminEntitlementTextsResponse extends BaseResponse {
  @Field(() => [AdminEntitlementText]) texts: AdminEntitlementText[];
}

@ObjectType('AdminEntitlementTextResponse')
export class AdminEntitlementTextResponse extends BaseResponse {
  @Field(() => AdminEntitlementText) text: AdminEntitlementText;
}

@InputType('AdminUpdateEntitlementTextInput')
export class AdminUpdateEntitlementTextInput {
  @Field(() => EntitlementTextScope) @IsEnum(EntitlementTextScope)
  scope: EntitlementTextScope;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(40)
  key: string;

  @Field(() => AdminLocalizedTextInput) @ValidateNested() @Type(() => AdminLocalizedTextInput)
  label: AdminLocalizedTextInput;
}

@ObjectType('AdminQuotaPack')
export class AdminQuotaPack {
  @Field(() => String) key: string;
  @Field(() => String) entitlement: string;
  @Field(() => AdminLocalizedText) name: AdminLocalizedText;
  @Field(() => Int) amount: number;
  @Field(() => Int) priceMinor: number;
  @Field(() => Int) order: number;
  @Field(() => Boolean) active: boolean;
}

@ObjectType('AdminQuotaPacksResponse')
export class AdminQuotaPacksResponse extends BaseResponse {
  @Field(() => [AdminQuotaPack]) packs: AdminQuotaPack[];
}

@ObjectType('AdminQuotaPackResponse')
export class AdminQuotaPackResponse extends BaseResponse {
  @Field(() => AdminQuotaPack) pack: AdminQuotaPack;
}

@InputType('AdminSaveQuotaPackInput')
export class AdminSaveQuotaPackInput {
  @Field(() => String, { description: 'مفتاح الحزمة — موجود = تعديل، جديد = إنشاء' })
  @IsString() @IsNotEmpty() @MaxLength(40)
  key: string;

  @Field(() => String, { description: 'مفتاح حصّة شهرية (atlas_credits · ai_essay_grading)' })
  @IsString() @IsNotEmpty() @MaxLength(40)
  entitlement: string;

  @Field(() => AdminLocalizedTextInput) @ValidateNested() @Type(() => AdminLocalizedTextInput)
  name: AdminLocalizedTextInput;

  @Field(() => Int) @IsInt() @Min(1) amount: number;
  @Field(() => Int, { description: 'بأصغر وحدة' }) @IsInt() @Min(1) priceMinor: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
}

@InputType('AdminGrantSubscriptionInput')
export class AdminGrantSubscriptionInput {
  @Field(() => ID) @IsMongoId()
  platform: string;

  @Field(() => String, { description: 'مفتاح الباقة — nawa · kayan · sarh' }) @IsString() @IsNotEmpty() @MaxLength(40)
  plan: string;

  @Field(() => SubscriptionPeriod) @IsEnum(SubscriptionPeriod)
  period: SubscriptionPeriod;

  @Field(() => PaymentMethod, { description: 'OFFLINE = استلمت مبلغًا برّه السيستم · COMPLIMENTARY = مجّانًا' })
  @IsIn([PaymentMethod.OFFLINE, PaymentMethod.COMPLIMENTARY])
  method: PaymentMethod;

  @Field(() => Int, { nullable: true, description: 'المبلغ المستلَم بأصغر وحدة — مطلوب مع OFFLINE' })
  @IsOptional() @IsInt() @Min(1) @Max(TOPUP_MAX_MINOR)
  amountMinor?: number | null;

  @Field(() => String, { description: 'سبب التفعيل — بيتسجّل على المعاملة' })
  @IsString() @IsNotEmpty() @MaxLength(PAYMENT_REASON_MAX)
  reason: string;
}

@ObjectType('AdminGrantedSubscription')
export class AdminGrantedSubscription {
  @Field(() => ID) _id: string;
  @Field(() => ID) platform: string;
  @Field(() => String) planKey: string;
  @Field(() => SubscriptionPeriod, { nullable: true }) period: SubscriptionPeriod | null;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date) endsAt: Date;
  @Field(() => ID, { description: 'المعاملة اللي اتسجّلت للتفعيل' }) payment: string;
}

@ObjectType('AdminGrantSubscriptionResponse')
export class AdminGrantSubscriptionResponse extends BaseResponse {
  @Field(() => AdminGrantedSubscription) subscription: AdminGrantedSubscription;
}

@InputType('AdminSetEntitlementOverrideInput')
export class AdminSetEntitlementOverrideInput {
  @Field(() => ID) @IsMongoId()
  platform: string;

  @Field(() => AdminEntitlementValueInput) @ValidateNested() @Type(() => AdminEntitlementValueInput)
  value: AdminEntitlementValueInput;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300)
  reason?: string | null;

  @Field(() => Date, { nullable: true, description: 'فاضي = لحد ما يتشال' }) @IsOptional() @IsDate()
  expiresAt?: Date | null;
}

@ObjectType('AdminEntitlementOverride')
export class AdminEntitlementOverride {
  @Field(() => String) key: string;
  @Field(() => Boolean, { nullable: true }) enabled: boolean | null;
  @Field(() => Int, { nullable: true }) limit: number | null;
  @Field(() => String) reason: string;
  @Field(() => Date, { nullable: true }) expiresAt: Date | null;
}

@ObjectType('AdminPlatformBilling')
export class AdminPlatformBilling {
  @Field(() => String) state: string;
  @Field(() => Boolean) active: boolean;
  @Field(() => String, { nullable: true }) planKey: string | null;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => Int, { description: 'رصيد محفظة مالك المنصّة' }) ownerBalanceMinor: number;
  @Field(() => [AdminEntitlement]) entitlements: AdminEntitlement[];
  @Field(() => [AdminEntitlementOverride]) overrides: AdminEntitlementOverride[];
}

@ObjectType('AdminPlatformBillingResponse')
export class AdminPlatformBillingResponse extends BaseResponse {
  @Field(() => AdminPlatformBilling) billing: AdminPlatformBilling;
}

@ObjectType('AdminTransferMethod')
export class AdminTransferMethod {
  @Field(() => ID) _id: string;
  @Field(() => TransferMethodKind) kind: TransferMethodKind;
  @Field(() => AdminLocalizedText) label: AdminLocalizedText;
  @Field(() => String) number: string;
  @Field(() => String) holderName: string;
  @Field(() => AdminLocalizedText) instructions: AdminLocalizedText;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) order: number;
}

@ObjectType('AdminTransferMethodsResponse')
export class AdminTransferMethodsResponse extends BaseResponse {
  @Field(() => [AdminTransferMethod]) methods: AdminTransferMethod[];
}

@ObjectType('AdminTransferMethodResponse')
export class AdminTransferMethodResponse extends BaseResponse {
  @Field(() => AdminTransferMethod) method: AdminTransferMethod;
}

@InputType('AdminSaveTransferMethodInput')
export class AdminSaveTransferMethodInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = وسيلة جديدة' }) @IsOptional() @IsMongoId()
  method?: string | null;

  @Field(() => TransferMethodKind) @IsEnum(TransferMethodKind)
  kind: TransferMethodKind;

  @Field(() => AdminLocalizedTextInput) @ValidateNested() @Type(() => AdminLocalizedTextInput)
  label: AdminLocalizedTextInput;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(80)
  number: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(120)
  holderName?: string | null;

  @Field(() => AdminLocalizedTextInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => AdminLocalizedTextInput)
  instructions?: AdminLocalizedTextInput | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
}

@ObjectType('AdminTopUpUser')
export class AdminTopUpUser {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('AdminTopUpRequest')
export class AdminTopUpRequest {
  @Field(() => ID) _id: string;
  @Field(() => AdminTopUpUser, { nullable: true }) user: AdminTopUpUser | null;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int, { nullable: true }) approvedMinor: number | null;
  @Field(() => TopUpStatus) status: TopUpStatus;
  @Field(() => TopUpPurpose) purpose: TopUpPurpose;
  @Field(() => AdminLocalizedText) methodLabel: AdminLocalizedText;
  @Field(() => String) methodNumber: string;
  @Field(() => String) senderNumber: string;
  @Field(() => String, { nullable: true }) reference: string | null;
  @Field(() => String, { nullable: true }) rejectReason: string | null;
  @Field(() => String, { nullable: true }) planKey: string | null;
  @Field(() => SubscriptionPeriod, { nullable: true }) planPeriod: SubscriptionPeriod | null;
  @Field(() => ID, { nullable: true }) platform: string | null;
  @Field(() => String, { nullable: true, description: 'كود خصم محجوز — المبلغ المحوَّل محسوب بعده، والموافقة بتفعّل بيه' }) promoCode: string | null;
  @Field(() => Int, { nullable: true }) promoDiscountMinor: number | null;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) reviewedAt: Date | null;

  proof: string;
}

@ObjectType('AdminTopUpRequestsResponse')
export class AdminTopUpRequestsResponse extends BaseResponse {
  @Field(() => [AdminTopUpRequest]) requests: AdminTopUpRequest[];
  @Field(() => Int) total: number;
}

@ObjectType('AdminReviewTopUpResponse')
export class AdminReviewTopUpResponse extends BaseResponse {
  @Field(() => AdminTopUpRequest) request: AdminTopUpRequest;
  @Field(() => Int, { nullable: true, description: 'رصيد المستخدم بعد الموافقة' }) balanceMinor: number | null;
  @Field(() => Boolean, { description: 'الطلب غرضه اشتراك واتفعّل' }) subscribed: boolean;
  @Field(() => String, { nullable: true, description: 'غرضه اشتراك وماتفعّلش — الرصيد اتضاف والسبب هنا' })
  subscribeError: string | null;
}

@InputType('AdminReviewTopUpInput')
export class AdminReviewTopUpInput {
  @Field(() => ID) @IsMongoId()
  request: string;

  @Field(() => Boolean) @IsBoolean()
  approve: boolean;

  @Field(() => Int, { nullable: true, description: 'اللي وصل فعلًا — فاضي = المبلغ المكتوب في الطلب' })
  @IsOptional() @IsInt() @Min(1) @Max(TOPUP_MAX_MINOR)
  approvedMinor?: number | null;

  @Field(() => String, { nullable: true, description: 'مطلوب مع الرفض — صاحب الطلب بيقراه' })
  @IsOptional() @IsString() @MaxLength(500)
  rejectReason?: string | null;
}

@InputType('AdminAdjustWalletInput')
export class AdminAdjustWalletInput {
  @Field(() => ID) @IsMongoId()
  user: string;

  @Field(() => Int, { description: 'موجب = إضافة، سالب = خصم — بأصغر وحدة' }) @IsInt() @Min(-TOPUP_MAX_MINOR) @Max(TOPUP_MAX_MINOR)
  amountMinor: number;

  @Field(() => String, { description: 'بيظهر للمستخدم في سجلّ محفظته' }) @IsString() @IsNotEmpty() @MaxLength(300)
  note: string;
}

@ObjectType('AdminAdjustWalletResponse')
export class AdminAdjustWalletResponse extends BaseResponse {
  @Field(() => Int) balanceMinor: number;
}

const toEntitlement = (
  key: string,
  definition: EntitlementDefinition,
  value: EntitlementValue,
  used: number | null,
): AdminEntitlement => ({
  key,
  kind: definition.kind,
  group: definition.group,
  label: definition.label,
  unit: definition.unit ?? null,
  enabled: typeof value === 'boolean' ? value : null,
  limit: typeof value === 'number' ? value : null,
  used,
});

const planEntitlements = (values: EntitlementValues): AdminEntitlement[] =>
  ENTITLEMENT_KEYS.map((key) => {
    const definition: EntitlementDefinition = ENTITLEMENTS[key];
    return toEntitlement(key, definition, values?.[key] ?? definition.fallback, null);
  });

export const toAdminPlan = (plan: PlanDocument): AdminBillingPlan => ({
  key: plan.key,
  kind: plan.kind,
  name: plan.name,
  description: plan.description,
  prices: plan.prices,
  recommended: plan.recommended,
  visible: plan.visible,
  order: plan.order,
  features: plan.features ?? [],
  entitlements: planEntitlements(plan.entitlements),
});

export const toAdminUsage = (rows: EntitlementUsage[]): AdminEntitlement[] =>
  rows.map((row) => toEntitlement(row.key, row.definition, row.value, row.used));

export const toEntitlementValue = (input: AdminEntitlementValueInput): EntitlementValue =>
  typeof input.enabled === 'boolean' ? input.enabled : (input.limit as number);

export const toAdminTransferMethod = (method: TransferMethodDocument): AdminTransferMethod => ({
  _id: String(method._id),
  kind: method.kind,
  label: method.label,
  number: method.number,
  holderName: method.holderName,
  instructions: method.instructions,
  active: method.active,
  order: method.order,
});

export const toAdminTopUp = (request: TopUpRequestDocument, user: AdminTopUpUser | null): AdminTopUpRequest => ({
  _id: String(request._id),
  user,
  amountMinor: request.amountMinor,
  approvedMinor: request.approvedMinor,
  status: request.status,
  purpose: request.purpose,
  methodLabel: request.method.label,
  methodNumber: request.method.number,
  senderNumber: request.senderNumber,
  reference: request.reference,
  rejectReason: request.rejectReason,
  planKey: request.intent?.plan ?? null,
  planPeriod: request.intent?.period ?? null,
  platform: request.intent ? String(request.intent.platform) : null,
  promoCode: request.intent?.promo?.code ?? null,
  promoDiscountMinor: request.intent?.promo?.discountMinor ?? null,
  createdAt: request.createdAt as Date,
  reviewedAt: request.reviewedAt,
  proof: request.proof,
});
