import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiOffer } from '../../offers/models/offer.model';
import { ApiOrder } from '../../orders/models/order.model';
import { PaymentProviderKey, PaymentProviderKind } from '@academyos/enums';

@ObjectType('ApiStorePaymentMethod')
export class ApiStorePaymentMethod {
  @Field(() => ID, { description: 'التثبيت — بيتبعت في `createOrder`' }) _id: string;
  @Field(() => PaymentProviderKey) provider: PaymentProviderKey;
  @Field(() => PaymentProviderKind) kind: PaymentProviderKind;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true, description: 'اسم المحفظة لو أكتر من واحدة' }) label: string | null;
  @Field(() => String) tagline: string;
  @Field(() => String) brandColor: string;
  @Field(() => String) brandMark: string;
  @Field(() => String) logo: string;
}

@ObjectType('ApiStoreOffersResponse')
export class ApiStoreOffersResponse extends BaseResponse {
  @Field(() => [ApiOffer]) offers: ApiOffer[];
  @Field(() => [ApiStorePaymentMethod]) methods: ApiStorePaymentMethod[];
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiPaymentProofUploadResponse')
export class ApiPaymentProofUploadResponse extends BaseResponse {
  @Field(() => String) uploadUrl: string;
  @Field(() => String, { description: 'بيتبعت في `submitPaymentProof.receiptKey`' }) receiptKey: string;
  @Field(() => Int) expiresInSec: number;
}

@ObjectType('ApiPaymentInstruction')
export class ApiPaymentInstruction {
  @Field(() => String) key: string;
  @Field(() => String) label: string;
  @Field(() => String) value: string;
  @Field(() => Boolean) ltr: boolean;
  @Field(() => Boolean, { description: 'نص طويل (تعليمات) مش قيمة تتنسخ' }) multiline: boolean;
}

@ObjectType('ApiStoreOrderResponse')
export class ApiStoreOrderResponse extends BaseResponse {
  @Field(() => ApiOrder) order: ApiOrder;
  @Field(() => [ApiPaymentInstruction], { description: 'للتحويل اليدوي — فاضية للبوابات' })
  instructions: ApiPaymentInstruction[];
  @Field(() => Int, { description: 'إثباتات مرفوضة قبل كده' }) rejectedProofs: number;
}

@ObjectType('ApiCreateOrderResponse')
export class ApiCreateOrderResponse extends BaseResponse {
  @Field(() => ApiOrder) order: ApiOrder;
  @Field(() => String, { nullable: true, description: 'للبوابات — صفحة الدفع عندها' }) redirectUrl: string | null;
}

@ObjectType('ApiCouponPreviewResponse')
export class ApiCouponPreviewResponse extends BaseResponse {
  @Field(() => String, { description: 'الكود مطبّعًا' }) code: string;
  @Field(() => Int) discountMinor: number;
  @Field(() => Int, { description: 'المطلوب دفعه بعد الخصم' }) amountMinor: number;
}

@ObjectType('ApiMyOrdersResponse')
export class ApiMyOrdersResponse extends BaseResponse {
  @Field(() => [ApiOrder]) orders: ApiOrder[];
}
