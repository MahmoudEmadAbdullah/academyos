import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AttemptStatus, AttendanceSource, AttendanceStatus } from '@academyos/enums';

@ObjectType('ApiRecordAttendanceRow')
export class ApiRecordAttendanceRow {
  @Field(() => ID) session: string;
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => AttendanceStatus) status: AttendanceStatus;
  @Field(() => Int) lateMinutes: number;
  @Field(() => AttendanceSource) source: AttendanceSource;
}

@ObjectType('ApiRecordEdit')
export class ApiRecordEdit {
  @Field(() => Date) at: Date;
  @Field(() => String) title: string;
  @Field(() => String) by: string;
  @Field(() => AttendanceStatus, { nullable: true }) from: AttendanceStatus | null;
  @Field(() => AttendanceStatus) to: AttendanceStatus;
  @Field(() => String) reason: string;
}

@ObjectType('ApiRecordAttendance')
export class ApiRecordAttendance {
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => [ApiRecordAttendanceRow]) recent: ApiRecordAttendanceRow[];
}

@ObjectType('ApiRecordLesson')
export class ApiRecordLesson {
  @Field(() => ID) lesson: string;
  @Field(() => String) title: string;
  @Field(() => String) kind: string;
  @Field(() => Boolean) opened: boolean;
  @Field(() => Float, { nullable: true, description: 'تغطية الفيديو ٠–١ — null = غير متاح' }) coverage: number | null;
  @Field(() => Boolean) completed: boolean;
  @Field(() => Boolean, { description: 'عليه واجب منشور' }) homework: boolean;
}

@ObjectType('ApiRecordInstructor')
export class ApiRecordInstructor {
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true, description: 'رابط الصورة للعرض' }) photoUrl: string | null;
}

@ObjectType('ApiRecordCourse')
export class ApiRecordCourse {
  @Field(() => ID) course: string;
  @Field(() => String) title: string;
  @Field(() => [ApiRecordInstructor], { description: 'مدرّسو الكورس بالترتيب — الأول رئيسي، وفاضية = باسم المنصّة' }) instructors: ApiRecordInstructor[];
  @Field(() => Int) completed: number;
  @Field(() => Int) total: number;
  @Field(() => [ApiRecordLesson]) lessons: ApiRecordLesson[];
}

@ObjectType('ApiRecordAssessment')
export class ApiRecordAssessment {
  @Field(() => ID) exam: string;
  @Field(() => String) title: string;
  @Field(() => Boolean, { description: 'واجب' }) homework: boolean;
  @Field(() => String, { description: 'not_started · in_progress · submitted · graded · missed' }) state: string;
  @Field(() => AttemptStatus, { nullable: true }) status: AttemptStatus | null;
  @Field(() => Float, { nullable: true }) score: number | null;
  @Field(() => Float, { nullable: true }) maxScore: number | null;
  @Field(() => Boolean, { description: 'النتيجة اتعلنت للطالب' }) released: boolean;
  @Field(() => Date, { nullable: true }) submittedAt: Date | null;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
}

@ObjectType('ApiRecordGuardian')
export class ApiRecordGuardian {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => Boolean, { description: 'أوقف الرسائل' }) optedOut: boolean;
}

@ObjectType('ApiStandingPart')
export class ApiStandingPart {
  @Field(() => String) key: string;
  @Field(() => Int) weight: number;
  @Field(() => Float, { nullable: true, description: '٠–١ — null = مفيش بيانات' }) value: number | null;
}

@ObjectType('ApiStudentStanding')
export class ApiStudentStanding {
  @Field(() => Int, { nullable: true, description: '٠–١٠٠ — null = بيانات غير كافية' }) score: number | null;
  @Field(() => Boolean) insufficient: boolean;
  @Field(() => [ApiStandingPart]) parts: ApiStandingPart[];
}

@ObjectType('ApiStudentRecordResponse')
export class ApiStudentRecordResponse extends BaseResponse {
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) studentCode: string | null;
  @Field(() => ApiRecordAttendance) attendance: ApiRecordAttendance;
  @Field(() => [ApiRecordCourse]) courses: ApiRecordCourse[];
  @Field(() => [ApiRecordAssessment]) assessments: ApiRecordAssessment[];
  @Field(() => ApiRecordGuardian, { nullable: true }) guardian: ApiRecordGuardian | null;
  @Field(() => [ApiRecordEdit], { description: 'تعديلات الحضور اليدوية — مين غيّر إيه وليه' }) edits: ApiRecordEdit[];
  @Field(() => ApiStudentStanding) standing: ApiStudentStanding;
}
