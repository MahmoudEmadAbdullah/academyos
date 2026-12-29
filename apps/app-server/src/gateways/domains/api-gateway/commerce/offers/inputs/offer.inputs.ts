import { Field, ID, InputType, Int } from '@nestjs/graphql';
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
import { BUNDLE_MAX_COURSES } from 'src/shared/constants';
import { OfferScope } from '@academyos/enums';

@InputType('ApiSaveOfferInput')
export class ApiSaveOfferInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = عرض جديد' }) @IsOptional() @IsString()
  offer?: string | null;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(80) title: string;

  @Field(() => OfferScope) @IsEnum(OfferScope) scope: OfferScope;

  @Field(() => ID, { nullable: true, description: 'مع `COURSE` بس' }) @IsOptional() @IsString()
  course?: string | null;

  @Field(() => [ID], { nullable: true, description: 'مع `BUNDLE` بس — كورسات الباقة' })
  @IsOptional() @IsArray() @ArrayMaxSize(BUNDLE_MAX_COURSES) @IsString({ each: true })
  courses?: string[] | null;

  @Field(() => Int, { description: 'بالقروش' }) @IsInt() @Min(1) @Max(100_000_000) priceMinor: number;

  @Field(() => Int, { nullable: true, description: 'فاضي = مدى الحياة' }) @IsOptional() @IsInt() @Min(1) @Max(3650)
  durationDays?: number | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean;

  @Field(() => Int, { nullable: true, description: 'سعر الحجز المبكّر — مع `earlyEndsAt`، و`null` للاتنين بيشيله، وغيابهم بيسيبه' })
  @IsOptional() @IsInt() @Min(1) @Max(100_000_000)
  earlyPriceMinor?: number | null;

  @Field(() => Date, { nullable: true, description: 'نهاية الحجز المبكّر — لازم تكون في المستقبل' })
  @IsOptional() @IsDate() @Type(() => Date)
  earlyEndsAt?: Date | null;
}
