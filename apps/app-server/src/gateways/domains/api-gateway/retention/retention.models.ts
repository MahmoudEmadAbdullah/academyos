import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { NUDGE_BATCH_MAX } from 'src/shared/constants';
import { ApiOrderMethod } from '../commerce/orders/models/order.model';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../shared/models/pagination.model';
import { RiskLevel, RiskReason } from '@academyos/enums';

registerEnumType(RiskReason, { name: 'ApiRiskReason' });
registerEnumType(RiskLevel, { name: 'ApiRiskLevel' });

@ObjectType('ApiStudentContact')
export class ApiStudentContact {
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('ApiAtRiskStudent')
export class ApiAtRiskStudent {
  @Field(() => ID) platformAccount: string;
  @Field(() => ApiStudentContact) contact: ApiStudentContact;
  @Field(() => [RiskReason]) reasons: RiskReason[];
  @Field(() => RiskLevel) level: RiskLevel;
  @Field(() => Int, { description: 'من آخر نشاط — ومن أول الوصول لو مابدأش' }) daysInactive: number;
  @Field(() => Int, { nullable: true, description: 'لحد نهاية الاشتراك — null لو من غير نهاية' }) daysLeft: number | null;
  @Field(() => Date, { nullable: true }) lastActivityAt: Date | null;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => Int, { description: '٠–١٠٠ في كل اللي يقدر يفتحه' }) progressPercent: number;
  @Field(() => Date, { nullable: true, description: 'آخر تذكير بالبريد' }) lastNudgeAt: Date | null;
}

@ObjectType('ApiAtRiskSummary')
export class ApiAtRiskSummary {
  @Field(() => Int) total: number;
  @Field(() => Int) high: number;
  @Field(() => Int) neverStarted: number;
  @Field(() => Int) inactive: number;
  @Field(() => Int) expiring: number;
}

@ObjectType('ApiAtRiskStudentsResponse')
export class ApiAtRiskStudentsResponse extends BaseResponse {
  @Field(() => ApiAtRiskSummary) summary: ApiAtRiskSummary;
  @Field(() => [ApiAtRiskStudent]) students: ApiAtRiskStudent[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
  @Field(() => Int, { description: 'أقل أيام بين تذكيرين لنفس الطالب' }) cooldownDays: number;
}

@InputType('ApiAtRiskStudentsInput')
export class ApiAtRiskStudentsInput {
  @Field(() => RiskReason, { nullable: true }) @IsOptional() @IsEnum(RiskReason) reason?: RiskReason | null;
  @Field(() => Int, { nullable: true, defaultValue: 1 }) @IsOptional() @IsInt() @Min(1) page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 20 }) @IsOptional() @IsInt() @Min(1) @Max(50) limit?: number;
}

@ObjectType('ApiAbandonedCheckout')
export class ApiAbandonedCheckout {
  @Field(() => ID) order: string;
  @Field(() => String) code: string;
  @Field(() => ID) platformAccount: string;
  @Field(() => ApiStudentContact) contact: ApiStudentContact;
  @Field(() => String) title: string;
  @Field(() => Int) amountMinor: number;
  @Field(() => String) currency: string;
  @Field(() => String, { nullable: true }) couponCode: string | null;
  @Field(() => ApiOrderMethod, { description: 'طريقة الدفع اللي اختارها — بالاسم والشعار' }) method: ApiOrderMethod;
  @Field(() => Date) createdAt: Date;
  @Field(() => Boolean, { description: 'مدّة الطلب خلصت' }) expired: boolean;
  @Field(() => Date, { nullable: true }) lastNudgeAt: Date | null;
}

@ObjectType('ApiAbandonedSummary')
export class ApiAbandonedSummary {
  @Field(() => Int) count: number;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int, { description: 'طلبات اتدفعت بعد تذكير — مش بالضرورة بسببه' }) recoveredCount: number;
  @Field(() => Int) recoveredMinor: number;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiAbandonedCheckoutsResponse')
export class ApiAbandonedCheckoutsResponse extends BaseResponse {
  @Field(() => ApiAbandonedSummary) summary: ApiAbandonedSummary;
  @Field(() => [ApiAbandonedCheckout]) checkouts: ApiAbandonedCheckout[];
  @Field(() => Boolean, { description: 'التذكير التلقائي بعد ساعة' }) autoRemind: boolean;
  @Field(() => Int) cooldownDays: number;
  @Field(() => Int, { description: 'أيام النافذة اللي القايمة والأرقام بتغطّيها' }) windowDays: number;
}

@ObjectType('ApiNudgeResponse')
export class ApiNudgeResponse extends BaseResponse {
  @Field(() => Int) sent: number;
  @Field(() => Int, { description: 'من غير بريد' }) noEmail: number;
  @Field(() => Int, { description: 'اتبعتلهم قريب' }) recent: number;
}

@ObjectType('ApiRetentionSettingsResponse')
export class ApiRetentionSettingsResponse extends BaseResponse {
  @Field(() => Boolean) checkoutAutoRemind: boolean;
  @Field(() => Boolean) practiceRemind: boolean;
}

@InputType('ApiNudgeStudentsInput')
export class ApiNudgeStudentsInput {
  @Field(() => [ID]) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(NUDGE_BATCH_MAX) @IsString({ each: true })
  platformAccounts: string[];
}

@InputType('ApiNudgeCheckoutsInput')
export class ApiNudgeCheckoutsInput {
  @Field(() => [ID]) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(NUDGE_BATCH_MAX) @IsString({ each: true })
  orders: string[];
}

@InputType('ApiRetentionSettingsInput')
export class ApiRetentionSettingsInput {
  @Field(() => Boolean) @IsBoolean() checkoutAutoRemind: boolean;
}
