import { Field, Float, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsOptional, IsString, Matches } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiClassSession } from '../courses/schedule/schedule.models';
import {
  AttendanceRejection,
  AttendanceSource,
  AttendanceStatus,
  TuitionFlagState,
} from '@academyos/enums';

registerEnumType(AttendanceStatus, { name: 'ApiAttendanceStatus' });
registerEnumType(AttendanceSource, { name: 'ApiAttendanceSource' });
registerEnumType(AttendanceRejection, { name: 'ApiAttendanceRejection' });
registerEnumType(TuitionFlagState, { name: 'ApiTuitionFlagState' });

@ObjectType('ApiAttendanceTuitionFlag')
export class ApiAttendanceTuitionFlag {
  @Field(() => TuitionFlagState) state: TuitionFlagState;
  @Field(() => Int, { description: 'المتبقّي على الطالب للكورس لحد شهر الحصّة (من غير المستنّي قرار)' }) dueMinor: number;
  @Field(() => [String], { description: 'الشهور المفتوحة YYYY-MM' }) months: string[];
}

@ObjectType('ApiAttendanceCounts')
export class ApiAttendanceCounts {
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Int, { description: 'في الكشف ومالوش سجلّ' }) unmarked: number;
}

@ObjectType('ApiAttendanceRow')
export class ApiAttendanceRow {
  @Field(() => ID) student: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) studentCode: string | null;
  @Field(() => AttendanceStatus, { nullable: true }) status: AttendanceStatus | null;
  @Field(() => String, { description: 'الحالة للعرض: الحالة المسجّلة، أو not_started · pending · cancelled · unmarked' }) state: string;
  @Field(() => Int) lateMinutes: number;
  @Field(() => Date, { nullable: true }) checkedInAt: Date | null;
  @Field(() => AttendanceSource, { nullable: true }) source: AttendanceSource | null;
  @Field(() => Boolean, { description: 'اتعدّل يدويًّا مرّة على الأقل' }) edited: boolean;
  @Field(() => Boolean, { description: 'في كشف الحصّة — false = حضر وهو مش من مجموعتها/كورسها' }) expected: boolean;
  @Field(() => ApiAttendanceTuitionFlag, { nullable: true, description: '«لم يدفع» لكورس الحصّة — لمين معاه صلاحية الرسوم بس، وإلا `null`' })
  tuition?: ApiAttendanceTuitionFlag | null;
}

@ObjectType('ApiSessionAttendanceResponse')
export class ApiSessionAttendanceResponse extends BaseResponse {
  @Field(() => ApiClassSession) session: ApiClassSession;
  @Field(() => [ApiAttendanceRow]) rows: ApiAttendanceRow[];
  @Field(() => ApiAttendanceCounts) counts: ApiAttendanceCounts;
  @Field(() => Boolean, { description: 'الحضور اتاخد في الحصّة' }) opened: boolean;
  @Field(() => Boolean, { description: 'الغياب اتثبّت' }) closed: boolean;
  @Field(() => String, { nullable: true, description: 'عملة مبالغ «لم يدفع» — `null` لو العلامة مش ظاهرة للمنادي' }) tuitionCurrency?: string | null;
}

@ObjectType('ApiAttendanceCodeResponse')
export class ApiAttendanceCodeResponse extends BaseResponse {
  @Field(() => String) url: string;
  @Field(() => String, { description: 'صورة الكود SVG' }) svg: string;
  @Field(() => Date) expiresAt: Date;
  @Field(() => Int, { description: 'كل كام ثانية الكود يتجدّد' }) refreshSec: number;
}

@ObjectType('ApiAttendanceOverviewRow')
export class ApiAttendanceOverviewRow {
  @Field(() => ApiClassSession) session: ApiClassSession;
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Boolean) closed: boolean;
}

@ObjectType('ApiAttendanceOverviewResponse')
export class ApiAttendanceOverviewResponse extends BaseResponse {
  @Field(() => [ApiAttendanceOverviewRow]) rows: ApiAttendanceOverviewRow[];
}

@ObjectType('ApiAttendanceDeskRow')
export class ApiAttendanceDeskRow {
  @Field(() => ApiClassSession) session: ApiClassSession;
  @Field(() => String, { description: 'cancelled · later · open (التسجيل مفتوح: ربع ساعة قبل لحد النهاية) · ended' }) phase: string;
  @Field(() => String, { description: 'none · open · closed' }) attendance: string;
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Boolean, { description: 'ليها كورس أو مجموعة = ليها كشف' }) hasRoster: boolean;
}

@ObjectType('ApiAttendanceDeskResponse')
export class ApiAttendanceDeskResponse extends BaseResponse {
  @Field(() => String) day: string;
  @Field(() => Boolean, { description: 'الحضور الإلكتروني شغّال في المنصّة — مقفول = الكود مرفوض والتعديل اليدوي فاضل' }) enabled: boolean;
  @Field(() => [ApiAttendanceDeskRow]) sessions: ApiAttendanceDeskRow[];
  @Field(() => [ApiAttendanceDeskRow], { description: 'خلصت خلال أسبوع ومحدّش فتح حضورها (برّه اليوم المعروض)' }) missing: ApiAttendanceDeskRow[];
}

@ObjectType('ApiSetAttendanceResponse')
export class ApiSetAttendanceResponse extends BaseResponse {
  @Field(() => Int) count: number;
}

@ObjectType('ApiStudentAttendance')
export class ApiStudentAttendance {
  @Field(() => ID, { nullable: true }) session: string | null;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => Int, { nullable: true }) durationMin: number | null;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => AttendanceStatus, { nullable: true, description: 'المسجّلة — أو اللي هتتسجّل في المعاينة' }) status: AttendanceStatus | null;
  @Field(() => Int) lateMinutes: number;
  @Field(() => Date, { nullable: true }) checkedInAt: Date | null;
  @Field(() => Boolean, { description: 'اتسجّل قبل كده' }) already: boolean;
  @Field(() => AttendanceRejection, { nullable: true }) rejection: AttendanceRejection | null;
}

@ObjectType('ApiStudentAttendanceResponse')
export class ApiStudentAttendanceResponse extends BaseResponse {
  @Field(() => ApiStudentAttendance) attendance: ApiStudentAttendance;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

@InputType('ApiAttendanceSheetInput')
export class ApiAttendanceSheetInput {
  @Field(() => String, { description: 'YYYY-MM-DD بتوقيت القاهرة' }) @IsString() @Matches(DAY) from: string;
  @Field(() => String) @IsString() @Matches(DAY) to: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => ID, { nullable: true, description: 'طالب واحد — تقرير وليّ الأمر' }) @IsOptional() @IsString() student?: string | null;
}

@ObjectType('ApiAttendanceSheetSession')
export class ApiAttendanceSheetSession {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => Int) durationMin: number;
  @Field(() => ID, { nullable: true }) course: string | null;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => String, { nullable: true }) groupName: string | null;
  @Field(() => String, { nullable: true, description: 'مدرّس الحصّة — أو مدرّس الكورس الرئيسي للحصّة اليدوية' }) instructorName: string | null;
  @Field(() => Boolean, { description: 'الحضور اتقفل (الغياب اتكتب)' }) closed: boolean;
}

@ObjectType('ApiAttendanceSheetCell')
export class ApiAttendanceSheetCell {
  @Field(() => ID) session: string;
  @Field(() => String, { description: 'present · late · absent · excused · unmarked · pending' }) state: string;
  @Field(() => Int) lateMinutes: number;
}

@ObjectType('ApiAttendanceSheetStudent')
export class ApiAttendanceSheetStudent {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) code: string | null;
  @Field(() => [ID]) groups: string[];
  @Field(() => String, { nullable: true }) guardianName: string | null;
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => Int) unmarked: number;
  @Field(() => Float, { nullable: true, description: '(حاضر + متأخّر) ÷ (حاضر + متأخّر + غائب) — `null` = مفيش حصّة محسوبة' }) rate: number | null;
  @Field(() => [ApiAttendanceSheetCell]) cells: ApiAttendanceSheetCell[];
}

@ObjectType('ApiAttendanceSheetResponse')
export class ApiAttendanceSheetResponse extends BaseResponse {
  @Field(() => [ApiAttendanceSheetSession]) sessions: ApiAttendanceSheetSession[];
  @Field(() => [ApiAttendanceSheetStudent]) students: ApiAttendanceSheetStudent[];
  @Field(() => Boolean, { description: 'اتقصّت عند الحدّ — ضيّق الفترة أو الفلتر' }) truncated: boolean;
}
