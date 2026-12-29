import { Field, Float, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDate, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { DateOnlyScalar } from 'src/gateways/shared/scalars/date-only.scalar';
import { ApiClientContextInput } from './client-context.input';
import { ApiAffiliateReferralInput } from '../../../affiliates/affiliates.models';
import { Gender } from '@academyos/enums';

@InputType('ApiUtmInput')
export class ApiUtmInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_source?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_medium?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_campaign?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_content?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_term?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) utm_adset?: string;
}

@InputType('ApiCampaignTagInput')
export class ApiCampaignTagInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) source?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) medium?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) campaign?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) content?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) term?: string;
}

@InputType('ApiAdClickIdInput')
export class ApiAdClickIdInput {
  @Field(() => String) @IsString() @MaxLength(20) key: string;
  @Field(() => String) @IsString() @MaxLength(300) value: string;
}

@InputType('ApiAttributionPageInput')
export class ApiAttributionPageInput {
  @Field(() => String, { description: 'landing · article · dashboard' }) @IsString() @MaxLength(20) kind: string;
  @Field(() => String) @IsString() @MaxLength(300) slug: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) cta?: string;
}

@InputType('ApiSignupAttributionInput')
export class ApiSignupAttributionInput {
  @Field(() => ApiCampaignTagInput, { nullable: true, description: 'آخر زيارة بحملة' })
  @IsOptional() @ValidateNested() @Type(() => ApiCampaignTagInput)
  last?: ApiCampaignTagInput;

  @Field(() => ApiCampaignTagInput, { nullable: true, description: 'أول زيارة بحملة — الغايب = مجهول' })
  @IsOptional() @ValidateNested() @Type(() => ApiCampaignTagInput)
  first?: ApiCampaignTagInput;

  @Field(() => Float, { nullable: true, description: 'وقت آخر زيارة بحملة (ms)' })
  @IsOptional() @IsNumber()
  lastAt?: number;

  @Field(() => String, { nullable: true, description: 'معرّف آخر ضغطة على رابط حملة' })
  @IsOptional() @IsString() @MaxLength(40)
  click?: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) landing?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) referrer?: string;

  @Field(() => [ApiAdClickIdInput], { nullable: true })
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => ApiAdClickIdInput)
  adIds?: ApiAdClickIdInput[];

  @Field(() => ApiAttributionPageInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => ApiAttributionPageInput)
  page?: ApiAttributionPageInput;

  @Field(() => String, { nullable: true, description: 'عرفت أكاديمي أو إس منين؟ (HEARD_FROM_OPTIONS)' })
  @IsOptional() @IsString() @MaxLength(40)
  heardFrom?: string;

  @Field(() => String, { nullable: true, description: 'نوع العميل (CUSTOMER_SEGMENTS)' })
  @IsOptional() @IsString() @MaxLength(40)
  segment?: string;

  @Field(() => String, { nullable: true, description: 'عدد الطلاب (STUDENT_BANDS)' })
  @IsOptional() @IsString() @MaxLength(20)
  students?: string;

  @Field(() => String, { nullable: true, description: 'المادة' })
  @IsOptional() @IsString() @MaxLength(120)
  subject?: string;
}

@InputType('ApiRegisterInput')
export class ApiRegisterInput {
  @Field(() => String, { description: 'الـ verified token من verifyOtp' })
  @IsString() @IsNotEmpty()
  token: string;

  @Field(() => String)
  @IsString() @IsNotEmpty()
  fullname: string;

  @Field(() => String)
  @IsString() @MinLength(6)
  password: string;

  @Field(() => Gender)
  @IsEnum(Gender)
  gender: Gender;

  @Field(() => DateOnlyScalar, { description: 'YYYY-MM-DD' })
  @IsDate()
  dateOfBirth: Date;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  fcmToken?: string;

  @Field(() => ApiClientContextInput)
  @ValidateNested() @Type(() => ApiClientContextInput)
  context: ApiClientContextInput;

  @Field(() => ApiUtmInput, { nullable: true, description: 'حملة الرابط اللي جاب المستخدم — للتقارير بس' })
  @IsOptional() @ValidateNested() @Type(() => ApiUtmInput)
  utm?: ApiUtmInput;

  @Field(() => ApiSignupAttributionInput, { nullable: true, description: 'الحملة وإجابات «عرفتنا منين؟» — للتقارير بس، وردّ التسجيل واحد' })
  @IsOptional() @ValidateNested() @Type(() => ApiSignupAttributionInput)
  attribution?: ApiSignupAttributionInput;

  @Field(() => ApiAffiliateReferralInput, {
    nullable: true,
    description: 'كود الإحالة (من رابط أو خانة) — بيتسجّل بعد إنشاء الحساب، وردّ التسجيل واحد سواء الكود صالح أو لأ',
  })
  @IsOptional() @ValidateNested() @Type(() => ApiAffiliateReferralInput)
  referral?: ApiAffiliateReferralInput;
}
