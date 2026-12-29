import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import 'src/gateways/shared/graphql/billing-enums';
import { IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { TOPUP_MAX_MINOR } from 'src/shared/constants';
import { PaymentDocument } from 'src/domains/billing/payments/schemas/payment.schema';
import { APP_RETURN_URL_MAX, RETURN_PATH_MAX } from 'src/domains/billing/payments/utils/return-path.util';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiLocalizedText } from 'src/gateways/domains/api-gateway/intelligence/platform-insights/models/platform-insight.model';
import { ApiTopUpIntentInput } from './billing.models';
import {
  BillingGatewayKey,
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  SubscriptionPeriod,
} from '@academyos/enums';

@InputType('ApiPackIntentInput')
export class ApiPackIntentInput {
  @Field(() => ID, { description: 'المنصّة اللي الحزمة هتتضاف لها — لازم تكون ملك المنادي' }) @IsMongoId()
  platform: string;

  @Field(() => String, { description: 'مفتاح الحزمة (`quotaPacks`)' }) @IsString() @IsNotEmpty() @MaxLength(60)
  pack: string;
}

@ObjectType('ApiPaymentPack')
export class ApiPaymentPack {
  @Field(() => String) key: string;
  @Field(() => ApiLocalizedText) name: ApiLocalizedText;
  @Field(() => Int, { description: 'الكمّية (كريدت أطلس مثلًا)' }) amount: number;
}

@ObjectType('ApiBillingGateway')
export class ApiBillingGateway {
  @Field(() => BillingGatewayKey) key: BillingGatewayKey;
  @Field(() => String) name: string;
  @Field(() => [PaymentMethod], { description: 'الطرق اللي في صفحة البوابة' }) methods: PaymentMethod[];
}

@ObjectType('ApiBillingGatewaysResponse')
export class ApiBillingGatewaysResponse extends BaseResponse {
  @Field(() => [ApiBillingGateway], { description: 'المفعّلة بس — فاضية = زرار الدفع الإلكتروني مايظهرش' })
  gateways: ApiBillingGateway[];
}

@InputType('ApiStartGatewayPaymentInput')
export class ApiStartGatewayPaymentInput {
  @Field(() => BillingGatewayKey) @IsEnum(BillingGatewayKey)
  gateway: BillingGatewayKey;

  @Field(() => Int, { nullable: true, description: 'شحن رصيد بس — مع `intent` المبلغ بيتحسب في السيرفر' })
  @IsOptional() @IsInt() @Min(1) @Max(TOPUP_MAX_MINOR)
  amountMinor?: number | null;

  @Field(() => ApiTopUpIntentInput, { nullable: true, description: 'اشتراك لمنصّة — المبلغ = المطلوب ناقص الرصيد' })
  @IsOptional() @ValidateNested() @Type(() => ApiTopUpIntentInput)
  intent?: ApiTopUpIntentInput | null;

  @Field(() => ApiPackIntentInput, { nullable: true, description: 'حزمة إضافية لمنصّة — المبلغ = سعرها ناقص الرصيد، وبتتضاف بعد الدفع' })
  @IsOptional() @ValidateNested() @Type(() => ApiPackIntentInput)
  pack?: ApiPackIntentInput | null;

  @Field(() => String, {
    nullable: true,
    description: 'مسار الصفحة اللي الدفع بدأ منها في الداشبورد (`/platform/x/billing`) — الرجوع بيودّي عليها، والمرفوض = المحفظة',
  })
  @IsOptional() @IsString() @MaxLength(RETURN_PATH_MAX)
  returnPath?: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'رجوع تطبيق الموبايل (`academyos://teacher/billing`) — scheme من `MOBILE_RETURN_SCHEMES` بس، والمرفوض = رجوع الداشبورد',
  })
  @IsOptional() @IsString() @MaxLength(APP_RETURN_URL_MAX)
  appReturnUrl?: string | null;
}

@ObjectType('ApiGatewayPaymentQuote')
export class ApiGatewayPaymentQuote {
  @Field(() => Int, { description: 'اللي هيتضاف للمحفظة' }) amountMinor: number;
  @Field(() => Int, { description: 'رسوم الدفع الإلكتروني' }) feeMinor: number;
  @Field(() => Int, { description: 'اللي هيتدفع في صفحة البوابة' }) totalMinor: number;
  @Field(() => String) currency: string;
}

@ObjectType('ApiGatewayPaymentQuoteResponse')
export class ApiGatewayPaymentQuoteResponse extends BaseResponse {
  @Field(() => ApiGatewayPaymentQuote) quote: ApiGatewayPaymentQuote;
}

@ObjectType('ApiBillingPayment')
export class ApiBillingPayment {
  @Field(() => ID) _id: string;
  @Field(() => PaymentSource) source: PaymentSource;
  @Field(() => PaymentPurpose) purpose: PaymentPurpose;
  @Field(() => PaymentStatus) status: PaymentStatus;
  @Field(() => PaymentMethod, { nullable: true }) method: PaymentMethod | null;
  @Field(() => BillingGatewayKey, { nullable: true }) provider: BillingGatewayKey | null;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int) feeMinor: number;
  @Field(() => Int) totalMinor: number;
  @Field(() => String) currency: string;
  @Field(() => ID, { nullable: true }) platform: string | null;
  @Field(() => String, { nullable: true }) planKey: string | null;
  @Field(() => SubscriptionPeriod, { nullable: true }) period: SubscriptionPeriod | null;
  @Field(() => String, { nullable: true }) promoCode: string | null;
  @Field(() => Boolean, { description: 'الاشتراك المطلوب اتفعّل' }) subscribed: boolean;
  @Field(() => ApiPaymentPack, { nullable: true, description: 'الحزمة المطلوبة مع QUOTA_PACK' }) pack: ApiPaymentPack | null;
  @Field(() => Boolean, { description: 'الحزمة اتضافت لرصيد المنصّة' }) packAdded: boolean;
  @Field(() => Boolean, { description: 'اتدفعت والرصيد/الاشتراك اتعالج — الصفحة بتبطّل تسأل' }) settled: boolean;
  @Field(() => String, { nullable: true, description: 'رسالة البوابة مع الفشل' }) failureReason: string | null;
  @Field(() => String, { nullable: true, description: 'اتدفعت والغرض ماتنفّذش — الفلوس في المحفظة' }) fulfillmentError: string | null;
  @Field(() => String, { nullable: true, description: '«كمّل الدفع» — طول ما هي معلّقة ولسه في مهلتها' }) checkoutUrl: string | null;
  @Field(() => Date, { nullable: true }) expiresAt: Date | null;
  @Field(() => Date, { nullable: true }) paidAt: Date | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiBillingPaymentResponse')
export class ApiBillingPaymentResponse extends BaseResponse {
  @Field(() => ApiBillingPayment, { nullable: true }) payment: ApiBillingPayment | null;
}

@ObjectType('ApiStartGatewayPaymentResponse')
export class ApiStartGatewayPaymentResponse extends BaseResponse {
  @Field(() => ApiBillingPayment) payment: ApiBillingPayment;
  @Field(() => String, { description: 'صفحة البوابة — الداشبورد بيحوّل لها' }) checkoutUrl: string;
}

@ObjectType('ApiBillingPaymentsResponse')
export class ApiBillingPaymentsResponse extends BaseResponse {
  @Field(() => [ApiBillingPayment]) payments: ApiBillingPayment[];
  @Field(() => Int) total: number;
}

export const toApiPayment = (payment: PaymentDocument, now = new Date()): ApiBillingPayment => ({
  _id: String(payment._id),
  source: payment.source,
  purpose: payment.purpose,
  status: payment.status,
  method: payment.method,
  provider: payment.provider,
  amountMinor: payment.amountMinor,
  feeMinor: payment.feeMinor,
  totalMinor: payment.totalMinor,
  currency: payment.currency,
  platform: payment.platform ? String(payment.platform) : null,
  planKey: payment.intent?.plan ?? null,
  period: payment.intent?.period ?? null,
  promoCode: payment.intent?.promo?.code ?? null,
  subscribed: Boolean(payment.subscription),
  pack: payment.pack ? { key: payment.pack.key, name: payment.pack.name, amount: payment.pack.amount } : null,
  packAdded: payment.purpose === PaymentPurpose.QUOTA_PACK && Boolean(payment.fulfilledAt) && !payment.fulfillmentError,
  settled: payment.status === PaymentStatus.PAID ? Boolean(payment.fulfilledAt) : payment.status !== PaymentStatus.PENDING,
  failureReason: payment.failureReason,
  fulfillmentError: payment.fulfillmentError,
  checkoutUrl:
    payment.status === PaymentStatus.PENDING && payment.checkoutUrl && (!payment.expiresAt || payment.expiresAt > now)
      ? payment.checkoutUrl
      : null,
  expiresAt: payment.expiresAt,
  paidAt: payment.paidAt,
  createdAt: payment.createdAt as Date,
});
