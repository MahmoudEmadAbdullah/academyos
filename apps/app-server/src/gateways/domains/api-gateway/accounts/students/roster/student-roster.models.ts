import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsEnum, IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { STUDENT_NOTE_MAX } from '@academyos/constants';
import { GuardianRelation, PlatformAccountStatus } from '@academyos/enums';

@InputType('ApiStudentRosterInput')
export class ApiStudentRosterInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() group?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() course?: string | null;
  @Field(() => ID, { nullable: true, description: 'مدرّس — طلاب كورساته' }) @IsOptional() @IsMongoId() instructor?: string | null;
  @Field(() => String, { nullable: true, description: 'active · suspended' }) @IsOptional() @IsEnum(PlatformAccountStatus) status?: PlatformAccountStatus | null;
}

@ObjectType('ApiRosterRef')
export class ApiRosterRef {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
}

@ObjectType('ApiRosterCourse')
export class ApiRosterCourse {
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
  @Field(() => [ApiRosterRef]) instructors: ApiRosterRef[];
}

@ObjectType('ApiRosterGuardian')
export class ApiRosterGuardian {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => GuardianRelation, { nullable: true }) relation: GuardianRelation | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => Boolean, { description: 'وافق على التواصل ولم يوقفه' }) consent: boolean;
  @Field(() => Boolean) optedOut: boolean;
}

@ObjectType('ApiRosterAttendance')
export class ApiRosterAttendance {
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Float, { nullable: true }) rate: number | null;
}

@ObjectType('ApiRosterStudent')
export class ApiRosterStudent {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => String) status: string;
  @Field(() => Date, { nullable: true }) joinedAt: Date | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => ApiRosterGuardian, { nullable: true }) guardian: ApiRosterGuardian | null;
  @Field(() => [ApiRosterRef]) groups: ApiRosterRef[];
  @Field(() => [ApiRosterRef], { description: 'الكورسات اللي ليه وصول ساري ليها (فاضية لو `allCourses`)' }) courses: ApiRosterRef[];
  @Field(() => Boolean) allCourses: boolean;
  @Field(() => ApiRosterAttendance, { nullable: true, description: 'آخر ٣٠ يوم — `null` من غير صلاحية الحضور' }) attendance: ApiRosterAttendance | null;
  @Field(() => Int, { nullable: true, description: 'المستحقّ من رسوم السنتر بالقرش — `null` من غير صلاحية الرسوم' }) dueMinor: number | null;
}

@ObjectType('ApiStudentRosterResponse')
export class ApiStudentRosterResponse extends BaseResponse {
  @Field(() => [ApiRosterStudent]) students: ApiRosterStudent[];
  @Field(() => Boolean) truncated: boolean;
  @Field(() => [ApiRosterCourse]) courses: ApiRosterCourse[];
  @Field(() => [ApiRosterRef]) groups: ApiRosterRef[];
  @Field(() => [ApiRosterRef]) instructors: ApiRosterRef[];
  @Field(() => Boolean, { description: 'أعمدة الحضور متاحة لصاحب الطلب' }) withAttendance: boolean;
  @Field(() => Boolean, { description: 'أعمدة الرسوم متاحة لصاحب الطلب' }) withFees: boolean;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiStudentNoteResponse')
export class ApiStudentNoteResponse extends BaseResponse {
  @Field(() => String, { nullable: true }) note: string | null;
}

@InputType('ApiSaveStudentNoteInput')
export class ApiSaveStudentNoteInput {
  @Field(() => ID) @IsMongoId() student: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(STUDENT_NOTE_MAX) note?: string | null;
}
