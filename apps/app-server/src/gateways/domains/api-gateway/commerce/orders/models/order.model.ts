import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import {
  OfferScope,
  OrderStatus,
  PaymentProviderKey,
  PaymentProviderKind,
  ProofStatus,
} from '@academyos/enums';

registerEnumType(OrderStatus, { name: 'ApiOrderStatus' });
registerEnumType(ProofStatus, { name: 'ApiProofStatus' });

@ObjectType('ApiOrderSnapshot')
export class ApiOrderSnapshot {
  @Field(() => String) title: string;
  @Field(() => OfferScope) scope: OfferScope;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => [String], { description: 'عناوين كورسات الباقة وقت الشراء — فاضية لغير `BUNDLE`' })
  courseTitles: string[];
  @Field(() => Int, { nullable: true }) durationDays: number | null;
  @Field(() => Int, { description: 'المطلوب دفعه — بعد الكوبون' }) amountMinor: number;
  @Field(() => String) currency: string;
  @Field(() => String, { nullable: true }) couponCode: string | null;
  @Field(() => Int, { description: 'صفر من غير كوبون — السعر قبل الخصم = amountMinor + discountMinor' })
  discountMinor: number;
  @Field(() => Int, { nullable: true, description: 'السعر الأصلي لو الطلب اتعمل بسعر حجز مبكّر — `null` = بالسعر الأصلي' })
  listPriceMinor: number | null;
}

@ObjectType('ApiOrderEvent')
export class ApiOrderEvent {
  @Field(() => Date) at: Date;
  @Field(() => String) kind: string;
  @Field(() => String, { nullable: true }) note: string | null;
}

@ObjectType('ApiManualProof')
export class ApiManualProof {
  @Field(() => ID) _id: string;
  @Field(() => String) senderNumber: string;
  @Field(() => String, { nullable: true }) reference: string | null;
  @Field(() => Int, { nullable: true, description: '`null` = الطالب ماكتبهوش (الحقل اتشال من النموذج)' })
  amountMinor: number | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => ProofStatus) status: ProofStatus;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) reviewedAt: Date | null;

  receipt?: string | null;
}

@ObjectType('ApiOrderStudent')
export class ApiOrderStudent {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('ApiOrderMethod')
export class ApiOrderMethod {
  @Field(() => PaymentProviderKey) provider: PaymentProviderKey;
  @Field(() => PaymentProviderKind) kind: PaymentProviderKind;
  @Field(() => String) name: string;
  @Field(() => String) brandColor: string;
  @Field(() => String) brandMark: string;
  @Field(() => String) logo: string;
}

@ObjectType('ApiOrder')
export class ApiOrder {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) code: string;
  @Field(() => OrderStatus, { description: 'المعروضة — `PENDING` اللي عدّى ميعاده بيرجع `EXPIRED`' })
  status: OrderStatus;
  @Field(() => ApiOrderSnapshot) snapshot: ApiOrderSnapshot;
  @Field(() => ApiOrderMethod) method: ApiOrderMethod;
  @Field(() => ApiOrderStudent, { nullable: true, description: 'للداشبورد بس' }) student: ApiOrderStudent | null;
  @Field(() => ApiManualProof, { nullable: true, description: 'آخر إثبات تحويل' }) proof: ApiManualProof | null;
  @Field(() => Date) expiresAt: Date;
  @Field(() => Date, { nullable: true }) paidAt: Date | null;
  @Field(() => String, { nullable: true }) rejectionReason: string | null;
  @Field(() => String, { nullable: true }) refundReason: string | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiPlatformOrdersResponse')
export class ApiPlatformOrdersResponse extends BaseResponse {
  @Field(() => [ApiOrder]) data: ApiOrder[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType('ApiPlatformOrderResponse')
export class ApiPlatformOrderResponse extends BaseResponse {
  @Field(() => ApiOrder) order: ApiOrder;
  @Field(() => [ApiManualProof]) proofs: ApiManualProof[];
  @Field(() => [ApiOrderEvent]) events: ApiOrderEvent[];
}

@ObjectType('ApiOrdersSummary')
export class ApiOrdersSummary {
  @Field(() => Int) awaitingReview: number;
  @Field(() => Int) paidCount: number;
  @Field(() => Int) revenue30dMinor: number;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiOrdersSummaryResponse')
export class ApiOrdersSummaryResponse extends BaseResponse {
  @Field(() => ApiOrdersSummary) summary: ApiOrdersSummary;
}

@ObjectType('ApiOrderResponse')
export class ApiOrderResponse extends BaseResponse {
  @Field(() => ApiOrder) order: ApiOrder;
}
