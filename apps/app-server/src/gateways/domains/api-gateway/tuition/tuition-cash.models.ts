import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { TUITION_CASH } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTuitionPayment } from './tuition.models';
import { TuitionCashCloseStatus } from '@academyos/enums';

registerEnumType(TuitionCashCloseStatus, { name: 'ApiTuitionCashCloseStatus' });

@ObjectType('ApiTuitionDrawerReceipt')
export class ApiTuitionDrawerReceipt {
  @Field(() => ID) _id: string;
  @Field(() => Int) receiptNo: number;
  @Field(() => Int) amountMinor: number;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) reversedAt: Date | null;
  @Field(() => ID, { nullable: true }) student: string | null;
  @Field(() => String) studentName: string;
  @Field(() => String, { nullable: true }) studentCode: string | null;
}

@ObjectType('ApiTuitionDrawerResponse')
export class ApiTuitionDrawerResponse extends BaseResponse {
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Int) receipts: number;
  @Field(() => Int) reversed: number;
  @Field(() => Int, { description: 'المتوقّع في الدرج — الإيصالات غير الملغاة' }) expectedMinor: number;
  @Field(() => Date, { nullable: true }) from: Date | null;
  @Field(() => Date, { nullable: true }) to: Date | null;
  @Field(() => [ApiTuitionDrawerReceipt]) payments: ApiTuitionDrawerReceipt[];
}

@ObjectType('ApiTuitionCashDenomination')
export class ApiTuitionCashDenomination {
  @Field(() => Int) valueMinor: number;
  @Field(() => Int) count: number;
}

@ObjectType('ApiTuitionCashClose')
export class ApiTuitionCashClose {
  @Field(() => ID) _id: string;
  @Field(() => Int) closeNo: number;
  @Field(() => TuitionCashCloseStatus) status: TuitionCashCloseStatus;
  @Field(() => ID) collectorId: string;
  @Field(() => String) collector: string;
  @Field(() => String) currency: string;
  @Field(() => Date, { nullable: true }) from: Date | null;
  @Field(() => Date) to: Date;
  @Field(() => Int) receipts: number;
  @Field(() => Int) reversed: number;
  @Field(() => Int) expectedMinor: number;
  @Field(() => Int) countedMinor: number;
  @Field(() => Int, { description: 'المعدود − المتوقّع: موجب زيادة، سالب عجز' }) diffMinor: number;
  @Field(() => [ApiTuitionCashDenomination], { nullable: true }) denominations: ApiTuitionCashDenomination[] | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => Date, { nullable: true }) confirmedAt: Date | null;
  @Field(() => String, { nullable: true }) confirmedBy: string | null;
  @Field(() => String, { nullable: true }) confirmNote: string | null;
  @Field(() => Date, { nullable: true }) reopenedAt: Date | null;
  @Field(() => String, { nullable: true }) reopenedBy: string | null;
  @Field(() => String, { nullable: true }) reopenReason: string | null;
  @Field(() => Boolean, { description: 'المنادي يقدر يأكّدها أو يفتحها دلوقتي — للواجهة، والسيرفر بيفحص تاني' }) actionable: boolean;
}

@ObjectType('ApiTuitionOpenDrawer')
export class ApiTuitionOpenDrawer {
  @Field(() => ID) collector: string;
  @Field(() => String) name: string;
  @Field(() => Int) receipts: number;
  @Field(() => Int) expectedMinor: number;
  @Field(() => Date, { nullable: true }) from: Date | null;
}

@ObjectType('ApiTuitionCashOverview')
export class ApiTuitionCashOverview {
  @Field(() => String) month: string;
  @Field(() => Int) pending: number;
  @Field(() => Int) pendingMinor: number;
  @Field(() => Int) monthCountedMinor: number;
  @Field(() => Int) monthDiffMinor: number;
  @Field(() => Int) monthShortCount: number;
}

@ObjectType('ApiTuitionCashClosesResponse')
export class ApiTuitionCashClosesResponse extends BaseResponse {
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => [ApiTuitionCashClose]) closes: ApiTuitionCashClose[];
  @Field(() => Boolean, { description: 'المنادي مدير — بيشوف الكل والأرقام والأدراج' }) manager: boolean;
  @Field(() => ApiTuitionCashOverview, { nullable: true }) overview: ApiTuitionCashOverview | null;
  @Field(() => [ApiTuitionOpenDrawer], { description: 'مين شايل فلوس مااتقفلتش — للمدير بس' }) openDrawers: ApiTuitionOpenDrawer[];
}

@ObjectType('ApiTuitionCashCloseResponse')
export class ApiTuitionCashCloseResponse extends BaseResponse {
  @Field(() => ApiTuitionCashClose) close: ApiTuitionCashClose;
  @Field(() => [ApiTuitionPayment], { description: 'إيصالاتها — نسخة وقت القفل، وبتفضل بعد إعادة الفتح' }) payments: ApiTuitionPayment[];
  @Field(() => [String], { description: 'اسم الطالب لكل إيصال بنفس الترتيب' }) studentNames: string[];
}

@InputType('ApiTuitionCashDenominationInput')
export class ApiTuitionCashDenominationInput {
  @Field(() => Int) @IsInt() @Min(1) valueMinor: number;
  @Field(() => Int) @IsInt() @Min(0) count: number;
}

@InputType('ApiCloseTuitionCashInput')
export class ApiCloseTuitionCashInput {
  @Field(() => Int) @IsInt() @Min(0) countedMinor: number;
  @Field(() => Int) @IsInt() @Min(0) expectedSeenMinor: number;
  @Field(() => [ApiTuitionCashDenominationInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(TUITION_CASH.denominations)
  @ValidateNested({ each: true })
  @Type(() => ApiTuitionCashDenominationInput)
  denominations?: ApiTuitionCashDenominationInput[] | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(TUITION_CASH.note) note?: string | null;
  @Field(() => String) @IsString() @MaxLength(80) idempotencyKey: string;
}

@InputType('ApiTuitionCashClosesInput')
export class ApiTuitionCashClosesInput {
  @Field(() => TuitionCashCloseStatus, { nullable: true }) @IsOptional() @IsEnum(TuitionCashCloseStatus) status?: TuitionCashCloseStatus | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() collector?: string | null;
  @Field(() => String, { nullable: true, description: 'YYYY-MM' }) @IsOptional() @IsString() month?: string | null;
}
