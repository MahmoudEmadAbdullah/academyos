import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import 'src/gateways/shared/graphql/billing-enums';
import { IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { EntitlementDefinition, EntitlementKey, EntitlementValue, ENTITLEMENTS, ENTITLEMENT_KEYS, EntitlementValues, TOPUP_MAX_MINOR } from 'src/shared/constants';
import { SubscriptionDocument } from 'src/domains/billing/subscriptions/schemas/subscription.schema';
import { PricedQuote } from 'src/domains/billing/subscriptions/services/subscribe.service';
import { TopUpRequestDocument } from 'src/domains/billing/top-ups/schemas/top-up-request.schema';
import { TransferMethodDocument } from 'src/domains/billing/transfer-methods/schemas/transfer-method.schema';
import { WalletTransactionDocument } from 'src/domains/billing/wallets/schemas/wallet-transaction.schema';
import { QuotaPackDocument } from 'src/domains/billing/quota-packs/schemas/quota-pack.schema';
import { PlanDocument } from 'src/domains/billing/plans/schemas/plan.schema';
import { EntitlementCatalog, EntitlementUsage } from 'src/domains/billing/entitlements/services';
import { ResolvedBilling } from 'src/domains/billing/entitlements/utils/resolve-entitlements.util';
import { ApiLocalizedText } from 'src/gateways/domains/api-gateway/intelligence/platform-insights/models/platform-insight.model';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PAYMENT_PROOF_MAX_BYTES } from '@academyos/constants';
import {
  BillingState,
  EntitlementKind,
  PlanKind,
  QuoteKind,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus,
  TransferMethodKind,
  WalletDirection,
  WalletReason,
} from '@academyos/enums';

@ObjectType('ApiPlanEntitlement')
export class ApiPlanEntitlement {
  @Field(() => String) key: string;
  @Field(() => EntitlementKind) kind: EntitlementKind;
  @Field(() => String) group: string;
  @Field(() => ApiLocalizedText, { description: 'عنوان المجموعة — من القاعدة' }) groupLabel: ApiLocalizedText;
  @Field(() => ApiLocalizedText, { description: 'الاسم المعروض — من القاعدة' }) label: ApiLocalizedText;
  @Field(() => String, { nullable: true, description: 'count أو mb' }) unit: string | null;
  @Field(() => Boolean, { nullable: true }) enabled: boolean | null;
  @Field(() => Int, { nullable: true, description: '-1 = من غير حدّ' }) limit: number | null;
  @Field(() => Int, { nullable: true, description: 'المستعمَل دلوقتي — في `platformEntitlements` بس' })
  used: number | null;
  @Field(() => Int, { nullable: true, description: 'المشترى الباقي فوق حصّة الباقة — للحصص في `platformEntitlements` بس' })
  extra: number | null;
}

@ObjectType('ApiPlanPrices')
export class ApiPlanPrices {
  @Field(() => Int) monthly: number;
  @Field(() => Int) quarterly: number;
  @Field(() => Int) yearly: number;
}

@ObjectType('ApiBillingPlan')
export class ApiBillingPlan {
  @Field(() => String) key: string;
  @Field(() => PlanKind) kind: PlanKind;
  @Field(() => ApiLocalizedText) name: ApiLocalizedText;
  @Field(() => ApiLocalizedText) description: ApiLocalizedText;
  @Field(() => ApiPlanPrices, { nullable: true, description: 'بأصغر وحدة — صريح لكل فترة' })
  prices: ApiPlanPrices | null;
  @Field(() => Boolean) recommended: boolean;
  @Field(() => [ApiLocalizedText], { description: 'نقاط البطاقة — نص معروض باللغتين من القاعدة' })
  features: ApiLocalizedText[];
  @Field(() => [ApiPlanEntitlement]) entitlements: ApiPlanEntitlement[];
}

@ObjectType('ApiBillingPlansResponse')
export class ApiBillingPlansResponse extends BaseResponse {
  @Field(() => [ApiBillingPlan]) plans: ApiBillingPlan[];
  @Field(() => Int, { description: 'أيام التجربة المجانية لكل منصّة جديدة' }) trialDays: number;
}

@ObjectType('ApiPlatformSubscription')
export class ApiPlatformSubscription {
  @Field(() => BillingState) state: BillingState;
  @Field(() => Boolean, { description: 'false = اللوحة مقفولة للكتابة' }) active: boolean;
  @Field(() => Boolean, { description: 'المدّة خلصت ومفيش اشتراك شغّال — عكس `active`، صريح للواجهة' })
  expired: boolean;
  @Field(() => String, { nullable: true }) planKey: string | null;
  @Field(() => ApiLocalizedText, { nullable: true }) planName: ApiLocalizedText | null;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => Boolean, { description: 'المنادي مالك المنصّة — هو بس اللي بيدفع' }) isOwner: boolean;
  @Field(() => SubscriptionPeriod, { nullable: true, description: 'null للتجربة والمنصّة القديمة' })
  period: SubscriptionPeriod | null;
  @Field(() => Int, { nullable: true, description: 'اللي اتدفع في الاشتراك الجاري' }) priceMinor: number | null;
  @Field(() => Boolean, { description: 'بيتجدّد من المحفظة عند النهاية' }) autoRenew: boolean;
  @Field(() => String, { nullable: true, description: 'باقة مأجّلة تسري عند نهاية الفترة' }) nextPlanKey: string | null;
  @Field(() => SubscriptionPeriod, { nullable: true }) nextPlanPeriod: SubscriptionPeriod | null;
}

@ObjectType('ApiPlatformSubscriptionResponse')
export class ApiPlatformSubscriptionResponse extends BaseResponse {
  @Field(() => ApiPlatformSubscription) subscription: ApiPlatformSubscription;
}

@ObjectType('ApiPlatformEntitlementsResponse')
export class ApiPlatformEntitlementsResponse extends BaseResponse {
  @Field(() => ApiPlatformSubscription) subscription: ApiPlatformSubscription;
  @Field(() => [ApiPlanEntitlement]) entitlements: ApiPlanEntitlement[];
}

const toApiEntitlement = (
  key: EntitlementKey,
  definition: EntitlementDefinition,
  value: EntitlementValue,
  used: number | null,
  catalog: EntitlementCatalog,
  extra: number | null = null,
): ApiPlanEntitlement => ({
  key,
  kind: definition.kind,
  group: definition.group,
  groupLabel: catalog.group(key).label,
  label: catalog.label(key),
  unit: definition.unit ?? null,
  enabled: typeof value === 'boolean' ? value : null,
  limit: typeof value === 'number' ? value : null,
  used,
  extra,
});

const byGroupOrder = (catalog: EntitlementCatalog) => (a: EntitlementKey, b: EntitlementKey) =>
  catalog.group(a).order - catalog.group(b).order;

const planEntitlements = (values: EntitlementValues, catalog: EntitlementCatalog): ApiPlanEntitlement[] =>
  [...ENTITLEMENT_KEYS].sort(byGroupOrder(catalog)).map((key) => {
    const definition: EntitlementDefinition = ENTITLEMENTS[key];
    return toApiEntitlement(key, definition, values?.[key] ?? definition.fallback, null, catalog);
  });

export const toApiPlan = (plan: PlanDocument, catalog: EntitlementCatalog): ApiBillingPlan => ({
  key: plan.key,
  kind: plan.kind,
  name: plan.name,
  description: plan.description,
  prices: plan.prices,
  recommended: plan.recommended,
  features: plan.features ?? [],
  entitlements: planEntitlements(plan.entitlements, catalog),
});

export const toApiSubscription = (
  billing: ResolvedBilling,
  isOwner: boolean,
  current: SubscriptionDocument | null = null,
): ApiPlatformSubscription => ({
  state: billing.state,
  active: billing.active,
  expired: !billing.active,
  planKey: billing.planKey,
  planName: billing.planName,
  startsAt: billing.startsAt,
  endsAt: billing.endsAt,
  isOwner,
  period: current?.period ?? null,
  priceMinor: current ? current.planSnapshot.priceMinor : null,
  autoRenew: Boolean(current?.period && current.autoRenew),
  nextPlanKey: current?.nextPlan?.key ?? null,
  nextPlanPeriod: current?.nextPlan?.period ?? null,
});

export const toApiUsage = (rows: EntitlementUsage[], catalog: EntitlementCatalog): ApiPlanEntitlement[] =>
  [...rows]
    .sort((a, b) => byGroupOrder(catalog)(a.key, b.key))
    .map((row) => toApiEntitlement(row.key, row.definition, row.value, row.used, catalog, row.extra));

@ObjectType('ApiWallet')
export class ApiWallet {
  @Field(() => Int) balanceMinor: number;
  @Field(() => String, { description: 'رمز العملة — EGP' }) currency: string;
}

@ObjectType('ApiWalletResponse')
export class ApiWalletResponse extends BaseResponse {
  @Field(() => ApiWallet) wallet: ApiWallet;
}

@ObjectType('ApiWalletTransaction')
export class ApiWalletTransaction {
  @Field(() => ID) _id: string;
  @Field(() => WalletDirection) direction: WalletDirection;
  @Field(() => WalletReason) reason: WalletReason;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int, { nullable: true }) balanceAfterMinor: number | null;
  @Field(() => String) note: string;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiWalletTransactionsResponse')
export class ApiWalletTransactionsResponse extends BaseResponse {
  @Field(() => [ApiWalletTransaction]) transactions: ApiWalletTransaction[];
  @Field(() => Int) total: number;
}

@ObjectType('ApiTransferMethod')
export class ApiTransferMethod {
  @Field(() => ID) _id: string;
  @Field(() => TransferMethodKind) kind: TransferMethodKind;
  @Field(() => ApiLocalizedText) label: ApiLocalizedText;
  @Field(() => String) number: string;
  @Field(() => String) holderName: string;
  @Field(() => ApiLocalizedText) instructions: ApiLocalizedText;
}

@ObjectType('ApiTransferMethodsResponse')
export class ApiTransferMethodsResponse extends BaseResponse {
  @Field(() => [ApiTransferMethod]) methods: ApiTransferMethod[];
}

@ObjectType('ApiTopUpRequest')
export class ApiTopUpRequest {
  @Field(() => ID) _id: string;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int, { nullable: true, description: 'اللي اتضاف فعلًا بعد المراجعة' }) approvedMinor: number | null;
  @Field(() => TopUpStatus) status: TopUpStatus;
  @Field(() => TopUpPurpose) purpose: TopUpPurpose;
  @Field(() => ApiLocalizedText) methodLabel: ApiLocalizedText;
  @Field(() => String) methodNumber: string;
  @Field(() => String) senderNumber: string;
  @Field(() => String, { nullable: true }) reference: string | null;
  @Field(() => String, { nullable: true }) rejectReason: string | null;
  @Field(() => String, { nullable: true, description: 'الباقة المطلوبة مع purpose: SUBSCRIPTION' }) planKey: string | null;
  @Field(() => String, { nullable: true, description: 'كود الخصم المحجوز مع الطلب' }) promoCode: string | null;
  @Field(() => Int, { nullable: true, description: 'الخصم وقت الإرسال — بيتعاد حسابه عند التفعيل' }) promoDiscountMinor: number | null;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) reviewedAt: Date | null;
}

@ObjectType('ApiTopUpRequestsResponse')
export class ApiTopUpRequestsResponse extends BaseResponse {
  @Field(() => [ApiTopUpRequest]) requests: ApiTopUpRequest[];
}

@ObjectType('ApiTopUpRequestResponse')
export class ApiTopUpRequestResponse extends BaseResponse {
  @Field(() => ApiTopUpRequest) request: ApiTopUpRequest;
}

@ObjectType('ApiTopUpProofUploadResponse')
export class ApiTopUpProofUploadResponse extends BaseResponse {
  @Field(() => String, { description: 'PUT الصورة هنا بنفس النوع والحجم' }) uploadUrl: string;
  @Field(() => String, { description: 'بيتبعت مع createTopUpRequest' }) proofKey: string;
}

@ObjectType('ApiSubscriptionQuote')
export class ApiSubscriptionQuote {
  @Field(() => QuoteKind) kind: QuoteKind;
  @Field(() => Int) priceMinor: number;
  @Field(() => Int, { description: 'رصيد الأيام الباقية من الاشتراك الحالي' }) creditMinor: number;
  @Field(() => Int, { description: 'اللي هيتخصم دلوقتي بعد كود الخصم — صفر مع SCHEDULED' }) totalMinor: number;
  @Field(() => Int, { description: 'خصم الكود — صفر من غير كود' }) discountMinor: number;
  @Field(() => String, { nullable: true, description: 'الكود اللي اتطبّق، بشكله المطبَّع' }) promoCode: string | null;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date) endsAt: Date;
  @Field(() => Int, { description: 'رصيد محفظة المالك دلوقتي' }) balanceMinor: number;
  @Field(() => Int, { description: 'الناقص عن المطلوب — صفر لو الرصيد يكفّي' }) shortfallMinor: number;
}

@ObjectType('ApiSubscriptionQuoteResponse')
export class ApiSubscriptionQuoteResponse extends BaseResponse {
  @Field(() => ApiSubscriptionQuote) quote: ApiSubscriptionQuote;
}

@ObjectType('ApiSubscribeResponse')
export class ApiSubscribeResponse extends BaseResponse {
  @Field(() => ApiPlatformSubscription) subscription: ApiPlatformSubscription;
  @Field(() => Boolean, { description: 'التغيير اتأجّل لنهاية الفترة ومفيش خصم حصل' }) scheduled: boolean;
  @Field(() => Int, { nullable: true }) balanceMinor: number | null;
}

@InputType('ApiSubscribeInput')
export class ApiSubscribeInput {
  @Field(() => String, { description: 'مفتاح الباقة' }) @IsString() @IsNotEmpty() @MaxLength(40)
  plan: string;

  @Field(() => SubscriptionPeriod) @IsEnum(SubscriptionPeriod)
  period: SubscriptionPeriod;

  @Field(() => String, { nullable: true, description: 'كود خصم اختياري' }) @IsOptional() @IsString() @MaxLength(40)
  code?: string | null;
}

@InputType('ApiCreateTopUpProofUploadInput')
export class ApiCreateTopUpProofUploadInput {
  @Field(() => String, { description: 'jpeg أو png أو webp' }) @IsString() @IsNotEmpty()
  mimetype: string;

  @Field(() => Int) @IsInt() @Min(1) @Max(PAYMENT_PROOF_MAX_BYTES)
  sizeInBytes: number;
}

@InputType('ApiTopUpIntentInput')
export class ApiTopUpIntentInput {
  @Field(() => ID, { description: 'المنصّة المطلوب تفعيل الباقة لها — لازم تكون ملك المنادي' }) @IsMongoId()
  platform: string;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(40)
  plan: string;

  @Field(() => SubscriptionPeriod) @IsEnum(SubscriptionPeriod)
  period: SubscriptionPeriod;

  @Field(() => String, { nullable: true, description: 'كود الخصم اللي اتطبّق في حوار الاشتراك — بيتحجز مع الطلب وبيتفعّل بيه عند الموافقة' })
  @IsOptional() @IsString() @MaxLength(40)
  code?: string | null;
}

@InputType('ApiCreateTopUpRequestInput')
export class ApiCreateTopUpRequestInput {
  @Field(() => Int, { description: 'بأصغر وحدة' }) @IsInt() @Min(1) @Max(TOPUP_MAX_MINOR)
  amountMinor: number;

  @Field(() => ID) @IsMongoId()
  method: string;

  @Field(() => String, { description: 'الرقم أو الحساب اللي حوّلت منه' }) @IsString() @IsNotEmpty() @MaxLength(60)
  senderNumber: string;

  @Field(() => String, { nullable: true, description: 'رقم العملية لو موجود' }) @IsOptional() @IsString() @MaxLength(80)
  reference?: string | null;

  @Field(() => String, { description: 'من createTopUpProofUpload' }) @IsString() @IsNotEmpty() @MaxLength(300)
  proofKey: string;

  @Field(() => ApiTopUpIntentInput, { nullable: true, description: 'فاضي = شحن رصيد بس' })
  @IsOptional() @ValidateNested() @Type(() => ApiTopUpIntentInput)
  intent?: ApiTopUpIntentInput | null;
}

export const toApiTransaction = (row: WalletTransactionDocument): ApiWalletTransaction => ({
  _id: String(row._id),
  direction: row.direction,
  reason: row.reason,
  amountMinor: row.amountMinor,
  balanceAfterMinor: row.balanceAfterMinor,
  note: row.note,
  createdAt: row.createdAt as Date,
});

export const toApiTransferMethod = (method: TransferMethodDocument): ApiTransferMethod => ({
  _id: String(method._id),
  kind: method.kind,
  label: method.label,
  number: method.number,
  holderName: method.holderName,
  instructions: method.instructions,
});

export const toApiTopUp = (request: TopUpRequestDocument): ApiTopUpRequest => ({
  _id: String(request._id),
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
  promoCode: request.intent?.promo?.code ?? null,
  promoDiscountMinor: request.intent?.promo?.discountMinor ?? null,
  createdAt: request.createdAt as Date,
  reviewedAt: request.reviewedAt,
});

export const toApiQuote = (quote: PricedQuote, balanceMinor: number): ApiSubscriptionQuote => ({
  ...quote,
  balanceMinor,
  shortfallMinor: Math.max(0, quote.totalMinor - balanceMinor),
});

@ObjectType('ApiQuotaPack')
export class ApiQuotaPack {
  @Field(() => String) key: string;
  @Field(() => String, { description: 'مفتاح الحصّة اللي بتزوّدها' }) entitlement: string;
  @Field(() => ApiLocalizedText) name: ApiLocalizedText;
  @Field(() => Int) amount: number;
  @Field(() => Int, { description: 'بأصغر وحدة' }) priceMinor: number;
}

@ObjectType('ApiQuotaPacksResponse')
export class ApiQuotaPacksResponse extends BaseResponse {
  @Field(() => [ApiQuotaPack]) packs: ApiQuotaPack[];
}

@ObjectType('ApiBuyQuotaPackResponse')
export class ApiBuyQuotaPackResponse extends BaseResponse {
  @Field(() => String) entitlement: string;
  @Field(() => Int, { description: 'اللي اتضاف' }) added: number;
  @Field(() => Int, { description: 'المشترى الباقي بعد الإضافة' }) extra: number;
  @Field(() => Int, { description: 'رصيد المحفظة بعد الخصم' }) balanceMinor: number;
}

export const toApiQuotaPack = (pack: QuotaPackDocument): ApiQuotaPack => ({
  key: pack.key,
  entitlement: pack.entitlement,
  name: pack.name,
  amount: pack.amount,
  priceMinor: pack.priceMinor,
});

@ObjectType('ApiAtlasCredits')
export class ApiAtlasCredits {
  @Field(() => Int, { description: 'حصّة الباقة الشهرية — -1 من غير حدّ' }) limit: number;
  @Field(() => Int) used: number;
  @Field(() => Int, { description: 'المشترى الباقي' }) extra: number;
  @Field(() => Int, { nullable: true, description: 'الباقي من الاتنين — null لو من غير حدّ' }) remaining: number | null;
  @Field(() => Date) resetsAt: Date;
  @Field(() => Int, { description: 'كام توكن في الكريدت الواحد' }) tokensPerCredit: number;
}

@ObjectType('ApiAtlasCreditsResponse')
export class ApiAtlasCreditsResponse extends BaseResponse {
  @Field(() => ApiAtlasCredits) credits: ApiAtlasCredits;
}
