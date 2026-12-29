import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Types } from 'mongoose';
import { CouponDocument } from 'src/domains/commerce/coupons/schemas/coupon.schema';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CouponKind } from '@academyos/enums';

registerEnumType(CouponKind, { name: 'ApiCouponKind' });

@ObjectType('ApiCouponOffer')
export class ApiCouponOffer {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
}

@ObjectType('ApiCoupon')
export class ApiCoupon {
  @Field(() => ID) _id: string;
  @Field(() => String) code: string;
  @Field(() => CouponKind) kind: CouponKind;
  @Field(() => Int, { description: 'نسبة مع PERCENT، وبأصغر وحدة مع FIXED' }) value: number;
  @Field(() => [ApiCouponOffer], { description: 'فاضية = كل العروض' }) offers: ApiCouponOffer[];
  @Field(() => Int, { nullable: true }) maxUses: number | null;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int, { description: 'طلبات مدفوعة بالكوبون' }) usedCount: number;
  @Field(() => Int) discountMinor: number;
  @Field(() => Int) revenueMinor: number;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiCouponsResponse')
export class ApiCouponsResponse extends BaseResponse {
  @Field(() => [ApiCoupon]) coupons: ApiCoupon[];
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiCouponResponse')
export class ApiCouponResponse extends BaseResponse {
  @Field(() => ApiCoupon) coupon: ApiCoupon;
}

@InputType('ApiSaveCouponInput')
export class ApiSaveCouponInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = كوبون جديد' }) @IsOptional() @IsString()
  coupon?: string | null;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(24) code: string;

  @Field(() => CouponKind) @IsEnum(CouponKind) kind: CouponKind;

  @Field(() => Int) @IsInt() @Min(1) @Max(100_000_000) value: number;

  @Field(() => [ID], { nullable: true, description: 'فاضية = كل العروض' })
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true })
  offers?: string[] | null;

  @Field(() => Int, { nullable: true, description: 'فاضي = من غير حدّ' }) @IsOptional() @IsInt() @Min(1) @Max(1_000_000)
  maxUses?: number | null;

  @Field(() => Date, { nullable: true }) @IsOptional() @Type(() => Date) @IsDate() startsAt?: Date | null;
  @Field(() => Date, { nullable: true }) @IsOptional() @Type(() => Date) @IsDate() endsAt?: Date | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean;
}

export function toApiCoupon(coupon: CouponDocument): ApiCoupon {
  return {
    _id: String(coupon._id),
    code: coupon.code,
    kind: coupon.kind,
    value: coupon.value,
    offers: (coupon.offers ?? []).filter(Boolean).map((offer) => {
      const row = offer as unknown as { _id?: Types.ObjectId; title?: string };
      return { _id: String(row.title === undefined ? offer : row._id), title: row.title ?? '' };
    }),
    maxUses: coupon.maxUses ?? null,
    startsAt: coupon.startsAt ?? null,
    endsAt: coupon.endsAt ?? null,
    active: coupon.active,
    usedCount: Math.max(0, coupon.usedCount ?? 0),
    discountMinor: Math.max(0, coupon.discountMinor ?? 0),
    revenueMinor: Math.max(0, coupon.revenueMinor ?? 0),
    createdAt: coupon.createdAt ?? new Date(0),
  };
}
