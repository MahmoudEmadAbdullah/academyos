import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsMongoId, IsOptional, IsString } from 'class-validator';
import { TUITION_REMIND } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTuitionRef } from './tuition.models';
import { TuitionFlagState, TuitionKind, TuitionReminderChannel } from '@academyos/enums';

registerEnumType(TuitionReminderChannel, { name: 'ApiTuitionReminderChannel' });

@ObjectType('ApiUnpaidItem')
export class ApiUnpaidItem {
  @Field(() => ID) charge: string;
  @Field(() => ApiTuitionRef, { nullable: true }) course: ApiTuitionRef | null;
  @Field(() => ApiTuitionRef, { nullable: true }) group: ApiTuitionRef | null;
  @Field(() => TuitionKind) kind: TuitionKind;
  @Field(() => Int, { description: 'بعد الخصم' }) amountMinor: number;
  @Field(() => Int) paidMinor: number;
  @Field(() => Int) remainingMinor: number;
  @Field(() => Boolean, { description: 'انضمّ في نصّ الشهر — مستنّي قرار الإدارة' }) decision: boolean;
}

@ObjectType('ApiUnpaidRow')
export class ApiUnpaidRow {
  @Field(() => ID) student: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) guardianName: string | null;
  @Field(() => Boolean, { description: 'وليّ أمر بموافقة ومن غير إيقاف' }) guardianReachable: boolean;
  @Field(() => Boolean) hasEmail: boolean;
  @Field(() => Boolean) hasWhatsapp: boolean;
  @Field(() => TuitionFlagState) state: TuitionFlagState;
  @Field(() => Int) dueMinor: number;
  @Field(() => Int, { description: 'متأخّرات شهور قبل الشهر المعروض' }) arrearsMinor: number;
  @Field(() => [ApiUnpaidItem]) items: ApiUnpaidItem[];
  @Field(() => Date, { nullable: true }) lastEmailAt: Date | null;
  @Field(() => Date, { nullable: true }) lastWhatsappAt: Date | null;
}

@ObjectType('ApiUnpaidSummary')
export class ApiUnpaidSummary {
  @Field(() => Int) students: number;
  @Field(() => Int) dueMinor: number;
  @Field(() => Int) decisions: number;
  @Field(() => Int, { description: 'المطلوب في الشهر بعد الخصم (من غير المستنّي قرار)' }) expectedMinor: number;
  @Field(() => Int) collectedMinor: number;
}

@ObjectType('ApiUnpaidCourse')
export class ApiUnpaidCourse {
  @Field(() => ApiTuitionRef) course: ApiTuitionRef;
  @Field(() => Int) students: number;
  @Field(() => Int) dueMinor: number;
}

@ObjectType('ApiTuitionUnpaidResponse')
export class ApiTuitionUnpaidResponse extends BaseResponse {
  @Field(() => String) month: string;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => [ApiUnpaidRow]) rows: ApiUnpaidRow[];
  @Field(() => ApiUnpaidSummary) summary: ApiUnpaidSummary;
  @Field(() => [ApiUnpaidCourse]) courses: ApiUnpaidCourse[];
}

@InputType('ApiTuitionUnpaidInput')
export class ApiTuitionUnpaidInput {
  @Field(() => String, { nullable: true, description: 'YYYY-MM — الغايب الشهر الحالي' }) @IsOptional() @IsString() month?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() group?: string | null;
}

@InputType('ApiRemindTuitionInput')
export class ApiRemindTuitionInput {
  @Field(() => [ID]) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(TUITION_REMIND.bulkMax) @IsMongoId({ each: true }) students: string[];
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() month?: string | null;
  @Field(() => TuitionReminderChannel) @IsEnum(TuitionReminderChannel) channel: TuitionReminderChannel;
}

@ObjectType('ApiTuitionReminderResult')
export class ApiTuitionReminderResult {
  @Field(() => ID) student: string;
  @Field(() => String, { description: 'sent · skipped' }) status: string;
  @Field(() => String, { nullable: true, description: 'no_guardian · opted_out · no_email · no_whatsapp · cooldown · nothing_due' }) reason: string | null;
  @Field(() => String, { nullable: true, description: 'رابط محادثة واتساب بالنصّ — الشاشة بتفتحه من رقم السنتر' }) whatsappUrl: string | null;
}

@ObjectType('ApiRemindTuitionResponse')
export class ApiRemindTuitionResponse extends BaseResponse {
  @Field(() => [ApiTuitionReminderResult]) results: ApiTuitionReminderResult[];
  @Field(() => Int) sent: number;
}
