import { Field, Float, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AttendanceStatus, GuardianLinkSource, GuardianLinkStatus } from '@academyos/enums';

registerEnumType(GuardianLinkStatus, { name: 'ApiGuardianLinkStatus' });
registerEnumType(GuardianLinkSource, { name: 'ApiGuardianLinkSource' });

@ObjectType('ApiGuardianLink')
export class ApiGuardianLink {
  @Field(() => ID) _id: string;
  @Field(() => ID) student: string;
  @Field(() => String) studentName: string;
  @Field(() => String, { nullable: true }) studentCode: string | null;
  @Field(() => String) email: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => GuardianLinkStatus) status: GuardianLinkStatus;
  @Field(() => GuardianLinkSource) source: GuardianLinkSource;
  @Field(() => Boolean, { description: 'دخل بحسابه مرّة على الأقل' }) claimed: boolean;
  @Field(() => Boolean, { description: 'نفس بريد وليّ الأمر المسجّل على الطالب قبل كده — اقتراح للمطابقة' }) matchesContact: boolean;
  @Field(() => String, { nullable: true }) reason: string | null;
  @Field(() => Date, { nullable: true }) decidedAt: Date | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiGuardianLinksResponse')
export class ApiGuardianLinksResponse extends BaseResponse {
  @Field(() => [ApiGuardianLink]) links: ApiGuardianLink[];
  @Field(() => Int) pending: number;
}

@InputType('ApiAddGuardianLinkInput')
export class ApiAddGuardianLinkInput {
  @Field(() => ID) @IsString() student: string;
  @Field(() => String) @IsString() @MaxLength(254) email: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) name?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(20) phone?: string | null;
}

@InputType('ApiRequestGuardianLinkInput')
export class ApiRequestGuardianLinkInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String, { description: 'رقم الطالب في المنصّة (من «حسابي» أو من المدرّس)' }) @IsString() @MaxLength(12) studentCode: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) name?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(20) phone?: string | null;
}

@ObjectType('ApiGuardianChildCard')
export class ApiGuardianChildCard {
  @Field(() => ID, { description: 'معرّف الربط — صفحة الابن بيه' }) link: string;
  @Field(() => String) name: string;
}

@ObjectType('ApiGuardianHomeResponse')
export class ApiGuardianHomeResponse extends BaseResponse {
  @Field(() => String) email: string;
  @Field(() => [ApiGuardianChildCard]) children: ApiGuardianChildCard[];
  @Field(() => Int, { description: 'طلبات معلّقة — من غير أسماء لحد الاعتماد' }) pending: number;
}

@ObjectType('ApiGuardianSession')
export class ApiGuardianSession {
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => Int) durationMin: number;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => Boolean) online: boolean;
  @Field(() => Boolean) cancelled: boolean;
}

@ObjectType('ApiGuardianAttendanceRow')
export class ApiGuardianAttendanceRow {
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => AttendanceStatus) status: AttendanceStatus;
  @Field(() => Int) lateMinutes: number;
}

@ObjectType('ApiGuardianAttendance')
export class ApiGuardianAttendance {
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => [ApiGuardianAttendanceRow]) recent: ApiGuardianAttendanceRow[];
}

@ObjectType('ApiGuardianLesson')
export class ApiGuardianLesson {
  @Field(() => String) title: string;
  @Field(() => String) kind: string;
  @Field(() => Boolean) opened: boolean;
  @Field(() => Float, { nullable: true, description: 'نسبة مشاهدة الفيديو ٠–١ — null = غير متاح' }) coverage: number | null;
  @Field(() => Boolean) completed: boolean;
  @Field(() => Boolean) homework: boolean;
}

@ObjectType('ApiGuardianCourse')
export class ApiGuardianCourse {
  @Field(() => String) title: string;
  @Field(() => Int) completed: number;
  @Field(() => Int) total: number;
  @Field(() => [ApiGuardianLesson]) lessons: ApiGuardianLesson[];
}

@ObjectType('ApiGuardianAssessment')
export class ApiGuardianAssessment {
  @Field(() => String) title: string;
  @Field(() => Boolean) homework: boolean;
  @Field(() => String, { description: 'not_started · in_progress · submitted · result · missed — «submitted» = سلّم والنتيجة مش معلنة' }) state: string;
  @Field(() => Float, { nullable: true, description: 'المعلنة بس (canSeeResult)' }) score: number | null;
  @Field(() => Float, { nullable: true }) maxScore: number | null;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
}

@ObjectType('ApiGuardianChildResponse')
export class ApiGuardianChildResponse extends BaseResponse {
  @Field(() => String) name: string;
  @Field(() => [ApiGuardianSession], { description: 'حصص النهارده بتوقيت القاهرة' }) today: ApiGuardianSession[];
  @Field(() => ApiGuardianAttendance) attendance: ApiGuardianAttendance;
  @Field(() => [ApiGuardianCourse]) courses: ApiGuardianCourse[];
  @Field(() => [ApiGuardianAssessment]) assessments: ApiGuardianAssessment[];
}
