import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTuitionRef } from './tuition.models';

@ObjectType('ApiTuitionReportTotals')
export class ApiTuitionReportTotals {
  @Field(() => Int, { description: 'المحصّل في الفترة — إيصالات غير ملغاة بتاريخها' }) collectedMinor: number;
  @Field(() => Int) receipts: number;
  @Field(() => Int, { description: 'المحصّل في الفترة السابقة بنفس الطول' }) previousMinor: number;
  @Field(() => Float, { nullable: true, description: 'التغيّر عن السابقة — `null` لو السابقة صفر' }) change: number | null;
  @Field(() => Int) reversedMinor: number;
  @Field(() => Int) reversed: number;
  @Field(() => Int) discountMinor: number;
  @Field(() => Int) discounts: number;
  @Field(() => Int, { description: 'مطلوبات شهور الفترة بعد الخصم' }) expectedMinor: number;
  @Field(() => Int) paidOfExpectedMinor: number;
  @Field(() => Float, { nullable: true, description: 'نسبة التحصيل ٠–١ — `null` من غير مطلوب' }) rate: number | null;
  @Field(() => Int, { description: 'متأخّرات شهور قبل الشهر الحالي' }) arrearsMinor: number;
  @Field(() => Int) arrearsStudents: number;
}

@ObjectType('ApiTuitionReportDay')
export class ApiTuitionReportDay {
  @Field(() => String) day: string;
  @Field(() => Int) collectedMinor: number;
  @Field(() => Int) receipts: number;
}

@ObjectType('ApiTuitionReportLine')
export class ApiTuitionReportLine {
  @Field(() => ApiTuitionRef) course: ApiTuitionRef;
  @Field(() => ApiTuitionRef, { nullable: true }) group: ApiTuitionRef | null;
  @Field(() => Int) collectedMinor: number;
  @Field(() => Int) expectedMinor: number;
  @Field(() => Int) paidMinor: number;
  @Field(() => Float, { nullable: true }) rate: number | null;
  @Field(() => Int, { description: 'طلاب لسه عليهم من مطلوبات الفترة' }) owing: number;
}

@ObjectType('ApiTuitionReportCollector')
export class ApiTuitionReportCollector {
  @Field(() => ID) user: string;
  @Field(() => String) name: string;
  @Field(() => Int) collectedMinor: number;
  @Field(() => Int) receipts: number;
  @Field(() => Int) reversed: number;
  @Field(() => Int) reversedMinor: number;
}

@ObjectType('ApiTuitionReportDiscount')
export class ApiTuitionReportDiscount {
  @Field(() => ID) charge: string;
  @Field(() => String) student: string;
  @Field(() => String, { nullable: true }) studentCode: string | null;
  @Field(() => String) course: string;
  @Field(() => String, { nullable: true }) group: string | null;
  @Field(() => String, { nullable: true }) month: string | null;
  @Field(() => Int) amountMinor: number;
  @Field(() => String, { nullable: true }) reason: string | null;
  @Field(() => String, { nullable: true }) by: string | null;
  @Field(() => Date, { nullable: true }) at: Date | null;
}

@ObjectType('ApiTuitionReportArrears')
export class ApiTuitionReportArrears {
  @Field(() => String) month: string;
  @Field(() => Int) dueMinor: number;
  @Field(() => Int) students: number;
}

@ObjectType('ApiTuitionReportResponse')
export class ApiTuitionReportResponse extends BaseResponse {
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => [String]) months: string[];
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => ApiTuitionReportTotals) totals: ApiTuitionReportTotals;
  @Field(() => [ApiTuitionReportDay]) daily: ApiTuitionReportDay[];
  @Field(() => [ApiTuitionReportLine], { description: 'لكل كورس — مجموع مجموعاته' }) courses: ApiTuitionReportLine[];
  @Field(() => [ApiTuitionReportLine], { description: 'لكل (كورس، مجموعة) — الأقلّ تحصيلًا أول' }) groups: ApiTuitionReportLine[];
  @Field(() => [ApiTuitionReportCollector]) collectors: ApiTuitionReportCollector[];
  @Field(() => [ApiTuitionReportDiscount]) discounts: ApiTuitionReportDiscount[];
  @Field(() => [ApiTuitionReportArrears]) arrears: ApiTuitionReportArrears[];
}

@InputType('ApiTuitionReportInput')
export class ApiTuitionReportInput {
  @Field(() => String, { nullable: true, description: 'YYYY-MM-DD بتوقيت القاهرة — الغايب أول الشهر' }) @IsOptional() @IsString() from?: string | null;
  @Field(() => String, { nullable: true, description: 'YYYY-MM-DD — الغايب النهارده' }) @IsOptional() @IsString() to?: string | null;
}
