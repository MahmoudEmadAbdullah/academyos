import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Allow, IsArray, IsMongoId, IsOptional } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  AttendanceRejection,
  AttendanceStatus,
  PlatformAccountStatus,
  StudentCardAttendance,
  StudentCardScanError,
} from '@academyos/enums';

registerEnumType(StudentCardScanError, { name: 'ApiStudentCardScanError' });

registerEnumType(StudentCardAttendance, { name: 'ApiStudentCardAttendance' });

@ObjectType('ApiStudentCardRef')
export class ApiStudentCardRef {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('ApiStudentCard')
export class ApiStudentCard {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) code: string;
  @Field(() => [ApiStudentCardRef]) groups: ApiStudentCardRef[];
  @Field(() => Int, { description: 'رقم الإصدار — البطاقة البديلة بتطبع «بديلة ٢»' }) version: number;
  @Field(() => String, { description: 'محتوى الـQR — أرقام بس، والقارئ بيكتبه زي الكيبورد' }) token: string;
  @Field(() => String, { description: 'صورة الـQR بـSVG من السيرفر' }) svg: string;
}

@ObjectType('ApiStudentCardsResponse')
export class ApiStudentCardsResponse extends BaseResponse {
  @Field(() => [ApiStudentCard]) cards: ApiStudentCard[];
  @Field(() => Int, { description: 'اللي اتطلبوا ومالهمش بطاقة (اتحذفوا أو برّه المنصّة)' }) skipped: number;
}

@ObjectType('ApiStudentCardResponse')
export class ApiStudentCardResponse extends BaseResponse {
  @Field(() => ApiStudentCard) card: ApiStudentCard;
}

@InputType('ApiStudentCardsInput')
export class ApiStudentCardsInput {
  @Field(() => [ID], { nullable: true, description: 'طلاب بعينهم — أو مجموعة، أو الفاضي = كل النشطين' })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  students?: string[] | null;

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsMongoId()
  group?: string | null;
}

@ObjectType('ApiStudentCardScanStudent')
export class ApiStudentCardScanStudent {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => PlatformAccountStatus) status: PlatformAccountStatus;
}

@ObjectType('ApiStudentCardScanAttendance')
export class ApiStudentCardScanAttendance {
  @Field(() => StudentCardAttendance) state: StudentCardAttendance;
  @Field(() => AttendanceRejection, { nullable: true }) rejection: AttendanceRejection | null;
  @Field(() => ID, { nullable: true }) session: string | null;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => AttendanceStatus, { nullable: true }) status: AttendanceStatus | null;
  @Field(() => Int) lateMinutes: number;
  @Field(() => Date, { nullable: true }) checkedInAt: Date | null;
}

@ObjectType('ApiStudentCardScanResponse')
export class ApiStudentCardScanResponse extends BaseResponse {
  @Field(() => StudentCardScanError, { nullable: true, description: 'البطاقة مش صالحة أو اتبدّلت — من غير طالب' }) error: StudentCardScanError | null;
  @Field(() => ApiStudentCardScanStudent, { nullable: true }) student: ApiStudentCardScanStudent | null;
  @Field(() => ApiStudentCardScanAttendance, { nullable: true }) attendance: ApiStudentCardScanAttendance | null;
}

@InputType('ApiScanStudentCardInput')
export class ApiScanStudentCardInput {
  @Field(() => String) @Allow() card: string;
  @Field(() => Boolean, { nullable: true, description: 'تسجيل الحضور مع المسح — الافتراضي نعم' }) @Allow() attend?: boolean | null;
}
