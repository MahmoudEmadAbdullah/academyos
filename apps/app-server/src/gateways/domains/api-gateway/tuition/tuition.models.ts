import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { TUITION_LIMITS } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { TuitionKind } from '@academyos/enums';

registerEnumType(TuitionKind, { name: 'ApiTuitionKind' });

@ObjectType('ApiTuitionRef')
export class ApiTuitionRef {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('ApiTuitionPrice')
export class ApiTuitionPrice {
  @Field(() => ID) _id: string;
  @Field(() => ApiTuitionRef, { nullable: true }) course: ApiTuitionRef | null;
  @Field(() => ApiTuitionRef, { nullable: true, description: '`null` = سعر الكورس لكل مجموعاته' }) group: ApiTuitionRef | null;
  @Field(() => TuitionKind) kind: TuitionKind;
  @Field(() => Int) amountMinor: number;
}

@ObjectType('ApiTuitionPricesResponse')
export class ApiTuitionPricesResponse extends BaseResponse {
  @Field(() => [ApiTuitionPrice]) prices: ApiTuitionPrice[];
  @Field(() => String, { nullable: true, description: 'عملة المنصّة — `null` = ماتحدّدتش (الحفظ مسموح، التحصيل لأ)' }) currency: string | null;
}

@ObjectType('ApiTuitionPriceResponse')
export class ApiTuitionPriceResponse extends BaseResponse {
  @Field(() => ApiTuitionPrice) price: ApiTuitionPrice;
}

@ObjectType('ApiTuitionCharge')
export class ApiTuitionCharge {
  @Field(() => ID) _id: string;
  @Field(() => TuitionKind) kind: TuitionKind;
  @Field(() => String, { nullable: true, description: 'اسم الاشتراك — لمطلوب اشتراك خاصّ (الكورس ممكن يبقى `null`)' }) label: string | null;
  @Field(() => ID, { nullable: true }) subscription: string | null;
  @Field(() => String, { nullable: true, description: 'ميعاد الدفعة (YYYY-MM-DD) — للدفعات' }) dueOn: string | null;
  @Field(() => String, { nullable: true, description: 'YYYY-MM' }) month: string | null;
  @Field(() => Date, { nullable: true, description: 'الحصّة اللي حضرها — للي بالحصّة' }) sessionAt: Date | null;
  @Field(() => ApiTuitionRef, { nullable: true }) course: ApiTuitionRef | null;
  @Field(() => ApiTuitionRef, { nullable: true }) group: ApiTuitionRef | null;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int) discountMinor: number;
  @Field(() => String, { nullable: true }) discountReason: string | null;
  @Field(() => Int) paidMinor: number;
  @Field(() => Int) remainingMinor: number;
  @Field(() => String, { description: 'decision · waived · paid · partial · due — من الأرقام (`chargeState`)' }) state: string;
  @Field(() => String, { nullable: true, description: 'انضمّ في نصّ الشهر (YYYY-MM-DD)' }) joinedOn: string | null;
  @Field(() => String) currency: string;
}

@ObjectType('ApiTuitionReceiptLine')
export class ApiTuitionReceiptLine {
  @Field(() => ID) charge: string;
  @Field(() => String) label: string;
  @Field(() => String, { nullable: true }) month: string | null;
  @Field(() => Date, { nullable: true }) sessionAt: Date | null;
  @Field(() => Int) amountMinor: number;
}

@ObjectType('ApiTuitionPayment')
export class ApiTuitionPayment {
  @Field(() => ID) _id: string;
  @Field(() => Int) receiptNo: number;
  @Field(() => Int) amountMinor: number;
  @Field(() => String) currency: string;
  @Field(() => Date) createdAt: Date;
  @Field(() => String, { nullable: true }) collectedBy: string | null;
  @Field(() => [ApiTuitionReceiptLine]) lines: ApiTuitionReceiptLine[];
  @Field(() => Date, { nullable: true }) reversedAt: Date | null;
  @Field(() => String, { nullable: true }) reverseReason: string | null;
  @Field(() => Boolean, { description: 'دخل تقفيلة خزنة — مابيتلغاش إلا بعد إعادة فتحها' }) closed: boolean;
}

@ObjectType('ApiTuitionStudentInfo')
export class ApiTuitionStudentInfo {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => [ApiTuitionRef]) groups: ApiTuitionRef[];
  @Field(() => String, { nullable: true }) guardianName: string | null;
  @Field(() => String, { nullable: true }) guardianPhone: string | null;
}

@ObjectType('ApiTuitionStudentResponse')
export class ApiTuitionStudentResponse extends BaseResponse {
  @Field(() => ApiTuitionStudentInfo) student: ApiTuitionStudentInfo;
  @Field(() => String, { description: 'الشهر الحالي بتوقيت القاهرة (YYYY-MM)' }) month: string;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => [ApiTuitionCharge], { description: 'المفتوح وكل مطلوبات الشهر الحالي — الأقدم أول' }) charges: ApiTuitionCharge[];
  @Field(() => Int, { description: 'مجموع الباقي (من غير اللي مستنّي قرار)' }) dueMinor: number;
  @Field(() => [ApiTuitionPayment]) payments: ApiTuitionPayment[];
}

@ObjectType('ApiCollectTuitionResponse')
export class ApiCollectTuitionResponse extends BaseResponse {
  @Field(() => ApiTuitionPayment) payment: ApiTuitionPayment;
}

@InputType('ApiTuitionPriceInput')
export class ApiTuitionPriceInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => TuitionKind) @IsEnum(TuitionKind) kind: TuitionKind;
  @Field(() => Int) @IsInt() @Min(1) amountMinor: number;
}

@InputType('ApiTuitionAllocationInput')
export class ApiTuitionAllocationInput {
  @Field(() => ID) @IsString() charge: string;
  @Field(() => Int) @IsInt() @Min(1) amountMinor: number;
}

@InputType('ApiCollectTuitionInput')
export class ApiCollectTuitionInput {
  @Field(() => ID) @IsString() student: string;
  @Field(() => [ApiTuitionAllocationInput])
  @IsArray()
  @ArrayMaxSize(TUITION_LIMITS.allocations)
  @ValidateNested({ each: true })
  @Type(() => ApiTuitionAllocationInput)
  allocations: ApiTuitionAllocationInput[];
  @Field(() => String, { description: 'مفتاح لكل دوسة «تحصيل» — نفسه مرّتين = إيصال واحد' }) @IsString() @MaxLength(80) idempotencyKey: string;
}

@ObjectType('ApiTuitionSearchRow')
export class ApiTuitionSearchRow {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('ApiTuitionSearchResponse')
export class ApiTuitionSearchResponse extends BaseResponse {
  @Field(() => [ApiTuitionSearchRow]) students: ApiTuitionSearchRow[];
}
