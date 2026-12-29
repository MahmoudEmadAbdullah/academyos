import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTuitionCharge, ApiTuitionRef } from './tuition.models';
import { SUBSCRIPTION_LIMITS, TUITION_ACCESS } from '@academyos/constants';
import {
  EntitlementScope,
  OfferScope,
  StudentSubscriptionBilling,
  TuitionKind,
  TuitionSessionAccess,
} from '@academyos/enums';

registerEnumType(StudentSubscriptionBilling, { name: 'ApiStudentSubscriptionBilling' });
registerEnumType(TuitionSessionAccess, { name: 'ApiTuitionSessionAccess' });

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

@ObjectType('ApiTuitionSettings')
export class ApiTuitionSettings {
  @Field(() => Boolean, { description: 'ربط الوصول الأونلاين بالدفع — مقفول افتراضيًا' }) linkAccess: boolean;
  @Field(() => Int) graceDays: number;
  @Field(() => TuitionSessionAccess) sessionAccess: TuitionSessionAccess;
}

@ObjectType('ApiTuitionSettingsResponse')
export class ApiTuitionSettingsResponse extends BaseResponse {
  @Field(() => ApiTuitionSettings) settings: ApiTuitionSettings;
}

@InputType('ApiTuitionSettingsInput')
export class ApiTuitionSettingsInput {
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() linkAccess?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(TUITION_ACCESS.maxGraceDays) graceDays?: number | null;
  @Field(() => TuitionSessionAccess, { nullable: true }) @IsOptional() @IsEnum(TuitionSessionAccess) sessionAccess?: TuitionSessionAccess | null;
}

@ObjectType('ApiSubscriptionCourse')
export class ApiSubscriptionCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
}

@ObjectType('ApiSubscriptionInstallment')
export class ApiSubscriptionInstallment {
  @Field(() => String) dueOn: string;
  @Field(() => Int) amountMinor: number;
}

@ObjectType('ApiSubscriptionFreeze')
export class ApiSubscriptionFreeze {
  @Field(() => String) from: string;
  @Field(() => String) until: string;
  @Field(() => String) reason: string;
}

@ObjectType('ApiStudentSubscription')
export class ApiStudentSubscription {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'custom · group · online · grant' }) kind: string;
  @Field(() => StudentSubscriptionBilling, { nullable: true, description: '`null` للشراء من الموقع والمنحة' }) billing: StudentSubscriptionBilling | null;
  @Field(() => ID) student: string;
  @Field(() => String) studentName: string;
  @Field(() => String, { nullable: true }) studentCode: string | null;
  @Field(() => String) title: string;
  @Field(() => EntitlementScope) scope: EntitlementScope;
  @Field(() => [ApiSubscriptionCourse]) courses: ApiSubscriptionCourse[];
  @Field(() => ApiTuitionRef, { nullable: true }) group: ApiTuitionRef | null;
  @Field(() => Int) priceMinor: number;
  @Field(() => Int) discountPercent: number;
  @Field(() => String, { nullable: true }) discountReason: string | null;
  @Field(() => [ApiSubscriptionInstallment]) installments: ApiSubscriptionInstallment[];
  @Field(() => Date) startsAt: Date;
  @Field(() => String, { nullable: true }) endsOn: string | null;
  @Field(() => Date, { nullable: true, description: 'الوصول مفتوح لحد — `null` = من غير نهاية' }) accessUntil: Date | null;
  @Field(() => Date, { nullable: true, description: 'مدفوع لحد (من غير المهلة)' }) paidUntil: Date | null;
  @Field(() => String, { description: 'active · grace · overdue · frozen · ended · cancelled · scheduled' }) state: string;
  @Field(() => [ApiSubscriptionFreeze]) freezes: ApiSubscriptionFreeze[];
  @Field(() => Date, { nullable: true }) cancelledAt: Date | null;
  @Field(() => String, { nullable: true }) cancelReason: string | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Int, { description: 'الباقي على مطلوبات الاشتراك' }) dueMinor: number;
  @Field(() => [ApiTuitionCharge], { description: 'كشف الحساب — في ملف الطالب بس (القايمة فاضية)' }) charges: ApiTuitionCharge[];
  @Field(() => ID, { nullable: true }) order: string | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiStudentSubscriptionsResponse')
export class ApiStudentSubscriptionsResponse extends BaseResponse {
  @Field(() => [ApiStudentSubscription]) subscriptions: ApiStudentSubscription[];
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Int) graceDays: number;
}

@ObjectType('ApiSubscriptionCounts')
export class ApiSubscriptionCounts {
  @Field(() => Int) total: number;
  @Field(() => Int) active: number;
  @Field(() => Int) overdue: number;
  @Field(() => Int) frozen: number;
  @Field(() => Int, { description: 'ساري وبينتهي خلال ٧ أيام' }) expiring: number;
}

@ObjectType('ApiPlatformSubscriptionsResponse')
export class ApiPlatformSubscriptionsResponse extends BaseResponse {
  @Field(() => [ApiStudentSubscription]) subscriptions: ApiStudentSubscription[];
  @Field(() => ApiSubscriptionCounts) counts: ApiSubscriptionCounts;
  @Field(() => Int) totalFiltered: number;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@InputType('ApiPlatformSubscriptionsInput')
export class ApiPlatformSubscriptionsInput {
  @Field(() => String, { nullable: true, description: 'active · overdue · frozen · expiring · ended (للحالة)' }) @IsOptional() @IsString() @MaxLength(20) state?: string | null;
  @Field(() => String, { nullable: true, description: 'custom · group · online' }) @IsOptional() @IsString() @MaxLength(20) kind?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) search?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
}

@InputType('ApiSubscriptionInstallmentInput')
export class ApiSubscriptionInstallmentInput {
  @Field(() => String) @Matches(DAY) dueOn: string;
  @Field(() => Int) @IsInt() @Min(1) amountMinor: number;
}

@InputType('ApiCreateStudentSubscriptionInput')
export class ApiCreateStudentSubscriptionInput {
  @Field(() => [ID]) @IsArray() @ArrayMaxSize(SUBSCRIPTION_LIMITS.students) @IsString({ each: true }) students: string[];
  @Field(() => StudentSubscriptionBilling) @IsEnum(StudentSubscriptionBilling) billing: StudentSubscriptionBilling;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.title) title?: string | null;
  @Field(() => [ID], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(SUBSCRIPTION_LIMITS.courses) @IsString({ each: true }) courses?: string[] | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() allCourses?: boolean | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) priceMinor?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(100) discountPercent?: number | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.reason) discountReason?: string | null;
  @Field(() => [ApiSubscriptionInstallmentInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(SUBSCRIPTION_LIMITS.installments)
  @ValidateNested({ each: true })
  @Type(() => ApiSubscriptionInstallmentInput)
  installments?: ApiSubscriptionInstallmentInput[] | null;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(DAY) startsOn?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(DAY) endsOn?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.reason) note?: string | null;
}

@InputType('ApiUpdateStudentSubscriptionInput')
export class ApiUpdateStudentSubscriptionInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.title) title?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) priceMinor?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(100) discountPercent?: number | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.reason) discountReason?: string | null;
  @Field(() => Boolean, { nullable: true, description: 'مع `endsOn` — صريح عشان `null` معناه «من غير نهاية» مش «من غير تغيير»' }) @IsOptional() @IsBoolean() setEndsOn?: boolean | null;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(DAY) endsOn?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SUBSCRIPTION_LIMITS.reason) note?: string | null;
}

@InputType('ApiFreezeSubscriptionInput')
export class ApiFreezeSubscriptionInput {
  @Field(() => String) @Matches(MONTH) from: string;
  @Field(() => String) @Matches(MONTH) until: string;
  @Field(() => String) @IsString() @MaxLength(SUBSCRIPTION_LIMITS.reason) reason: string;
}

@ObjectType('ApiStudentSubscriptionResponse')
export class ApiStudentSubscriptionResponse extends BaseResponse {
  @Field(() => [ID]) ids: string[];
}

@ObjectType('ApiSitePlan')
export class ApiSitePlan {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => OfferScope) scope: OfferScope;
  @Field(() => [ApiTuitionRef]) courses: ApiTuitionRef[];
  @Field(() => Int) priceMinor: number;
  @Field(() => Int, { nullable: true }) durationDays: number | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) subscribers: number;
  @Field(() => Int, { description: 'بينتهي خلال ٧ أيام' }) expiring: number;
}

@ObjectType('ApiCenterPlan')
export class ApiCenterPlan {
  @Field(() => ID) _id: string;
  @Field(() => ApiTuitionRef, { nullable: true }) course: ApiTuitionRef | null;
  @Field(() => ApiTuitionRef, { nullable: true }) group: ApiTuitionRef | null;
  @Field(() => TuitionKind) kind: TuitionKind;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int) subscribers: number;
  @Field(() => Int) overdue: number;
}

@ObjectType('ApiSubscriptionPlansResponse')
export class ApiSubscriptionPlansResponse extends BaseResponse {
  @Field(() => [ApiSitePlan]) sitePlans: ApiSitePlan[];
  @Field(() => [ApiCenterPlan]) centerPlans: ApiCenterPlan[];
  @Field(() => Int) graceDays: number;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiMySubscription')
export class ApiMySubscription {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'custom · group · online · grant' }) kind: string;
  @Field(() => String) title: string;
  @Field(() => String) state: string;
  @Field(() => Date, { nullable: true }) accessUntil: Date | null;
  @Field(() => Int) dueMinor: number;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => String, { nullable: true, description: 'كورس التجديد من الموقع — لاشتراك الموقع بمدّة' }) renewCourse: string | null;
}

@ObjectType('ApiMySubscriptionsResponse')
export class ApiMySubscriptionsResponse extends BaseResponse {
  @Field(() => [ApiMySubscription]) subscriptions: ApiMySubscription[];
}
