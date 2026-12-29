import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { OfferScope } from '@academyos/enums';

registerEnumType(OfferScope, { name: 'ApiOfferScope' });

@ObjectType('ApiOfferCourse')
export class ApiOfferCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
}

@ObjectType('ApiOffer')
export class ApiOffer {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) title: string;
  @Field(() => OfferScope) scope: OfferScope;
  @Field(() => ApiOfferCourse, { nullable: true }) course: ApiOfferCourse | null;
  @Field(() => [ApiOfferCourse], { description: 'كورسات الباقة — فاضية لغير `BUNDLE`' })
  courses: ApiOfferCourse[];
  @Field(() => Int, { description: 'السعر الأصلي بالوحدة الصغرى — قروش' }) priceMinor: number;
  @Field(() => Int, { nullable: true, description: 'سعر الحجز المبكّر المحفوظ — للمحرّر' }) earlyPriceMinor: number | null;
  @Field(() => Date, { nullable: true, description: 'نهاية الحجز المبكّر المحفوظة — للمحرّر' }) earlyEndsAt: Date | null;
  @Field(() => Int, { description: 'السعر الساري دلوقتي (`offerPrice`) — اللي الطلب بيتحسب عليه. أقل من `priceMinor` = حجز مبكّر شغّال' })
  currentPriceMinor: number;
  @Field(() => Date, { nullable: true, description: 'نهاية السعر الساري لو مبكّر — للعدّاد؛ `null` = السعر الأصلي' })
  currentEndsAt: Date | null;
  @Field(() => Int, { nullable: true, description: '`null` = مدى الحياة' }) durationDays: number | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) position: number;
}

@ObjectType('ApiOffersResponse')
export class ApiOffersResponse extends BaseResponse {
  @Field(() => [ApiOffer]) offers: ApiOffer[];
  @Field(() => String, { nullable: true, description: 'عملة المنصّة — `null` لو مش محدّدة' }) currency: string | null;
}

@ObjectType('ApiOfferResponse')
export class ApiOfferResponse extends BaseResponse {
  @Field(() => ApiOffer) offer: ApiOffer;
}
