import { Field, Float, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AttendanceStatus, GuardianReportEmail } from '@academyos/enums';

registerEnumType(GuardianReportEmail, { name: 'ApiGuardianReportEmail' });

@ObjectType('ApiGuardianReportAttendance')
export class ApiGuardianReportAttendance {
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => AttendanceStatus) status: AttendanceStatus;
  @Field(() => Int) lateMinutes: number;
}

@ObjectType('ApiGuardianReportLesson')
export class ApiGuardianReportLesson {
  @Field(() => String) title: string;
  @Field(() => String) course: string;
}

@ObjectType('ApiGuardianReportItem')
export class ApiGuardianReportItem {
  @Field(() => String) title: string;
  @Field(() => Boolean) homework: boolean;
  @Field(() => Float, { nullable: true, description: 'النتيجة — المعلنة بس' }) score: number | null;
  @Field(() => Float, { nullable: true }) maxScore: number | null;
  @Field(() => Date, { nullable: true, description: '«مطلوب قريبًا»: ميعاد القفل' }) closesAt: Date | null;
}

@ObjectType('ApiGuardianReportUpdate', { description: '«تحديث لحصّة بتاريخ…» أو تعديل درجة اتشافت قبل كده' })
export class ApiGuardianReportUpdate {
  @Field(() => String, { description: 'attendance · grade' }) kind: 'attendance' | 'grade';
  @Field(() => String) title: string;
  @Field(() => Date, { nullable: true, description: 'تاريخ الحصّة الأصلي' }) date: Date | null;
  @Field(() => AttendanceStatus, { nullable: true }) statusFrom: AttendanceStatus | null;
  @Field(() => AttendanceStatus, { nullable: true }) statusTo: AttendanceStatus | null;
  @Field(() => Float, { nullable: true }) scoreFrom: number | null;
  @Field(() => Float, { nullable: true }) scoreTo: number | null;
  @Field(() => Float, { nullable: true }) maxScore: number | null;
}

@ObjectType('ApiGuardianPeriodSummary', { description: 'ملحق الأسبوع أو الشهر — أرقام بس' })
export class ApiGuardianPeriodSummary {
  @Field(() => Date) from: Date;
  @Field(() => Date) to: Date;
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Int, { nullable: true, description: 'نسبة الحضور — `null` من غير حصص' }) attendanceRate: number | null;
  @Field(() => Int) lessons: number;
  @Field(() => Int) results: number;
  @Field(() => Int, { nullable: true, description: 'متوسّط النتايج المعلنة ٪ — `null` من غيرها' }) average: number | null;
  @Field(() => Int) submitted: number;
  @Field(() => Int) missed: number;
}

@ObjectType('ApiGuardianReportChild')
export class ApiGuardianReportChild {
  @Field(() => String) name: string;
  @Field(() => [ApiGuardianReportAttendance]) attendance: ApiGuardianReportAttendance[];
  @Field(() => [ApiGuardianReportLesson]) lessons: ApiGuardianReportLesson[];
  @Field(() => [ApiGuardianReportItem]) results: ApiGuardianReportItem[];
  @Field(() => [ApiGuardianReportItem]) submitted: ApiGuardianReportItem[];
  @Field(() => [ApiGuardianReportItem]) missed: ApiGuardianReportItem[];
  @Field(() => [ApiGuardianReportItem]) due: ApiGuardianReportItem[];
  @Field(() => [ApiGuardianReportUpdate]) updates: ApiGuardianReportUpdate[];
  @Field(() => ApiGuardianPeriodSummary, { nullable: true, description: 'ملحق تقرير الجمعة' }) weekly: ApiGuardianPeriodSummary | null;
  @Field(() => ApiGuardianPeriodSummary, { nullable: true, description: 'ملحق تقرير آخر يوم في الشهر' }) monthly: ApiGuardianPeriodSummary | null;
}

@ObjectType('ApiGuardianReport')
export class ApiGuardianReport {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'YYYY-MM-DD بتوقيت القاهرة' }) day: string;
  @Field(() => Date) from: Date;
  @Field(() => Date) to: Date;
  @Field(() => [ApiGuardianReportChild]) children: ApiGuardianReportChild[];
}

@ObjectType('ApiGuardianReportSummary')
export class ApiGuardianReportSummary {
  @Field(() => ID) _id: string;
  @Field(() => String) day: string;
  @Field(() => [String]) children: string[];
  @Field(() => Boolean) opened: boolean;
}

@ObjectType('ApiGuardianReportsResponse')
export class ApiGuardianReportsResponse extends BaseResponse {
  @Field(() => [ApiGuardianReportSummary]) reports: ApiGuardianReportSummary[];
  @Field(() => Boolean, { description: 'وليّ الأمر قفل بريد التقرير' }) emailMuted: boolean;
}

@ObjectType('ApiGuardianReportResponse')
export class ApiGuardianReportResponse extends BaseResponse {
  @Field(() => ApiGuardianReport, { nullable: true }) report?: ApiGuardianReport;
}

@ObjectType('ApiGuardianReportLogRow')
export class ApiGuardianReportLogRow {
  @Field(() => ID) _id: string;
  @Field(() => String) day: string;
  @Field(() => String) email: string;
  @Field(() => [String]) children: string[];
  @Field(() => GuardianReportEmail) emailStatus: GuardianReportEmail;
  @Field(() => Date, { nullable: true }) openedAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('ApiGuardianReportLogResponse')
export class ApiGuardianReportLogResponse extends BaseResponse {
  @Field(() => [ApiGuardianReportLogRow]) rows: ApiGuardianReportLogRow[];
  @Field(() => Int) total: number;
}

@ObjectType('ApiGuardianReportPreviewResponse')
export class ApiGuardianReportPreviewResponse extends BaseResponse {
  @Field(() => ApiGuardianReportChild, { nullable: true }) report?: ApiGuardianReportChild;
  @Field(() => Boolean, { description: 'يوم فاضي — مالوش تقرير' }) empty: boolean;
}
