import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { SCHEDULE_BOARD_LIMITS, SCHEDULE_TEMPLATE_LIMITS } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CLASS_SESSION_LIMITS } from '@academyos/constants';
import { ClassSessionMode, ScheduleBoardColorBy, ScheduleBoardStatus } from '@academyos/enums';

registerEnumType(ScheduleBoardColorBy, { name: 'ApiScheduleBoardColorBy' });
registerEnumType(ScheduleBoardStatus, { name: 'ApiScheduleBoardStatus' });

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$|^24:00$/;

@ObjectType('ApiScheduleBoardBreak')
export class ApiScheduleBoardBreak {
  @Field(() => String) start: string;
  @Field(() => String) end: string;
}

@ObjectType('ApiScheduleBoardSettings')
export class ApiScheduleBoardSettings {
  @Field(() => [Int], { description: '٠ الأحد … ٦ السبت' }) workDays: number[];
  @Field(() => String) dayStart: string;
  @Field(() => String) dayEnd: string;
  @Field(() => Int) step: number;
  @Field(() => Int) defaultDurationMin: number;
  @Field(() => Int) gapMin: number;
  @Field(() => [ApiScheduleBoardBreak]) breaks: ApiScheduleBoardBreak[];
}

@ObjectType('ApiScheduleBoardEntry')
export class ApiScheduleBoardEntry {
  @Field(() => ID) _id: string;
  @Field(() => Int) weekday: number;
  @Field(() => String) start: string;
  @Field(() => Int) durationMin: number;
  @Field(() => ClassSessionMode) mode: ClassSessionMode;
  @Field(() => ID, { nullable: true }) room: string | null;
  @Field(() => String, { nullable: true }) url: string | null;
  @Field(() => ID, { nullable: true }) course: string | null;
  @Field(() => ID, { nullable: true }) instructor: string | null;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => String) title: string;
  @Field(() => String) notes: string;
  @Field(() => String, { nullable: true, description: 'مرّة واحدة في تاريخ (YYYY-MM-DD) — `null` = كل أسبوع' }) once: string | null;
}

@ObjectType('ApiScheduleBoardDemand')
export class ApiScheduleBoardDemand {
  @Field(() => ID) course: string;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => Int, { description: 'الحصص المطلوبة في الأسبوع' }) sessions: number;
}

@ObjectType('ApiScheduleBoardIssue')
export class ApiScheduleBoardIssue {
  @Field(() => String, { description: 'day · hours · break · step · room · instructor · group · travel · capacity' }) kind: string;
  @Field(() => String, { description: 'block · warn' }) severity: string;
  @Field(() => ID, { nullable: true }) otherId: string | null;
  @Field(() => String, { nullable: true }) otherTitle: string | null;
  @Field(() => Int, { nullable: true }) otherWeekday: number | null;
  @Field(() => String, { nullable: true }) otherStart: string | null;
  @Field(() => Int, { nullable: true }) otherDurationMin: number | null;
}

@ObjectType('ApiScheduleBoardProblem')
export class ApiScheduleBoardProblem {
  @Field(() => ID) entry: string;
  @Field(() => [ApiScheduleBoardIssue]) issues: ApiScheduleBoardIssue[];
}

@ObjectType('ApiScheduleBoardSuggestion')
export class ApiScheduleBoardSuggestion {
  @Field(() => Int) weekday: number;
  @Field(() => String) start: string;
  @Field(() => ID, { nullable: true }) room: string | null;
}

@ObjectType('ApiScheduleBoard')
export class ApiScheduleBoard {
  @Field(() => ID) _id: string;
  @Field(() => ApiScheduleBoardSettings) settings: ApiScheduleBoardSettings;
  @Field(() => ScheduleBoardColorBy) colorBy: ScheduleBoardColorBy;
  @Field(() => [ApiScheduleBoardEntry]) entries: ApiScheduleBoardEntry[];
  @Field(() => [ApiScheduleBoardDemand], { description: 'المطلوب أسبوعيًّا لكل كورس/مجموعة — درج «حصص لم تُجدول بعد»' }) demand: ApiScheduleBoardDemand[];
  @Field(() => String, { description: 'اسم الترم — الفاضي = لوحة من قبل الترمات (بتتعرض بتاريخها)' }) name: string;
  @Field(() => String, { nullable: true }) startsOn: string | null;
  @Field(() => String, { nullable: true }) endsOn: string | null;
  @Field(() => String, { description: 'upcoming · current · ended · undated — من التاريخ (`termState`)' }) state: string;
  @Field(() => String, { nullable: true, description: 'السنة الدراسية من بداية الترم (أغسطس ← يوليو)، مثل 2026/2027' }) academicYear: string | null;
  @Field(() => Boolean, { description: 'الترم انتهى — للقراءة بس' }) readOnly: boolean;
  @Field(() => [String]) holidays: string[];
  @Field(() => Boolean) remind: boolean;
  @Field(() => ScheduleBoardStatus) status: ScheduleBoardStatus;
  @Field(() => Boolean, { description: 'فيه تعديل بعد آخر نشر' }) dirty: boolean;
  @Field(() => Int) version: number;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => Int, { description: 'يتبعت مع كل كتابة — تعديل زميل في النصّ = SCHEDULE_BOARD_STALE' }) revision: number;
  @Field(() => [ApiScheduleBoardProblem], { description: 'مشاكل البنود الحالية (بعد تغيير الإعداد مثلًا)' }) problems: ApiScheduleBoardProblem[];
}

@ObjectType('ApiScheduleTerm')
export class ApiScheduleTerm {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) startsOn: string | null;
  @Field(() => String, { nullable: true }) endsOn: string | null;
  @Field(() => String, { description: 'upcoming · current · ended · undated' }) state: string;
  @Field(() => String, { nullable: true }) academicYear: string | null;
  @Field(() => ScheduleBoardStatus) status: ScheduleBoardStatus;
  @Field(() => Boolean) dirty: boolean;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => Int, { description: 'الحصص الأسبوعية في اللوحة' }) entries: number;
  @Field(() => Int) instructors: number;
  @Field(() => Int, { description: 'الحصص اللي اتولّدت (غير الملغاة)' }) sessions: number;
  @Field(() => Int, { description: 'اللي ميعادها عدّى منها' }) held: number;
}

@ObjectType('ApiScheduleTermsResponse')
export class ApiScheduleTermsResponse extends BaseResponse {
  @Field(() => [ApiScheduleTerm]) terms: ApiScheduleTerm[];
  @Field(() => [String], { description: 'السنين الدراسية اللي فيها ترمات — الأحدث أول' }) years: string[];
}

@InputType('ApiCreateScheduleTermInput')
export class ApiCreateScheduleTermInput {
  @Field(() => String) @IsString() @MaxLength(SCHEDULE_BOARD_LIMITS.name) name: string;
  @Field(() => String) @IsString() startsOn: string;
  @Field(() => String) @IsString() endsOn: string;
  @Field(() => ID, { nullable: true, description: 'ترم تتنسخ بنوده وإعداده' }) @IsOptional() @IsString() copyFrom?: string | null;
}

@ObjectType('ApiScheduleBoardResponse')
export class ApiScheduleBoardResponse extends BaseResponse {
  @Field(() => ApiScheduleBoard) board: ApiScheduleBoard;
  @Field(() => [ApiScheduleBoardIssue], { description: 'تنبيهات الحفظ (اتحفظ معاها)' }) warnings: ApiScheduleBoardIssue[];
}

@ObjectType('ApiScheduleBoardCheck')
export class ApiScheduleBoardCheck extends BaseResponse {
  @Field(() => [ApiScheduleBoardIssue]) issues: ApiScheduleBoardIssue[];
  @Field(() => [ApiScheduleBoardSuggestion]) suggestions: ApiScheduleBoardSuggestion[];
}

@ObjectType('ApiScheduleBoardPublishResponse')
export class ApiScheduleBoardPublishResponse extends BaseResponse {
  @Field(() => ApiScheduleBoard) board: ApiScheduleBoard;
  @Field(() => Int) created: number;
  @Field(() => Int) removed: number;
}

@InputType('ApiScheduleBoardBreakInput')
export class ApiScheduleBoardBreakInput {
  @Field(() => String) @Matches(TIME) start: string;
  @Field(() => String) @Matches(TIME) end: string;
}

@InputType('ApiScheduleBoardSettingsInput')
export class ApiScheduleBoardSettingsInput {
  @Field(() => [Int]) @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) workDays: number[];
  @Field(() => String) @Matches(TIME) dayStart: string;
  @Field(() => String) @Matches(TIME) dayEnd: string;
  @Field(() => Int) @IsIn([...SCHEDULE_BOARD_LIMITS.steps]) step: number;
  @Field(() => Int) @IsInt() @Min(5) @Max(CLASS_SESSION_LIMITS.maxDurationMin) defaultDurationMin: number;
  @Field(() => Int) @IsIn([...SCHEDULE_BOARD_LIMITS.gaps]) gapMin: number;
  @Field(() => [ApiScheduleBoardBreakInput]) @IsArray() @ArrayMaxSize(SCHEDULE_BOARD_LIMITS.breaks) @ValidateNested({ each: true }) @Type(() => ApiScheduleBoardBreakInput) breaks: ApiScheduleBoardBreakInput[];
}

@InputType('ApiScheduleBoardDemandInput')
export class ApiScheduleBoardDemandInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => Int) @IsInt() @Min(1) @Max(SCHEDULE_BOARD_LIMITS.demandSessions) sessions: number;
}

@InputType('ApiSaveScheduleBoardInput')
export class ApiSaveScheduleBoardInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(SCHEDULE_BOARD_LIMITS.name) name?: string | null;
  @Field(() => ApiScheduleBoardSettingsInput, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => ApiScheduleBoardSettingsInput) settings?: ApiScheduleBoardSettingsInput;
  @Field(() => ScheduleBoardColorBy, { nullable: true }) @IsOptional() @IsEnum(ScheduleBoardColorBy) colorBy?: ScheduleBoardColorBy;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() startsOn?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() endsOn?: string | null;
  @Field(() => [String], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(SCHEDULE_TEMPLATE_LIMITS.holidays) @IsString({ each: true }) holidays?: string[] | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() remind?: boolean;
  @Field(() => [ApiScheduleBoardDemandInput], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(SCHEDULE_BOARD_LIMITS.demand) @ValidateNested({ each: true }) @Type(() => ApiScheduleBoardDemandInput) demand?: ApiScheduleBoardDemandInput[] | null;
}

@InputType('ApiScheduleBoardEntryInput')
export class ApiScheduleBoardEntryInput {
  @Field(() => Int) @IsInt() @Min(0) @Max(6) weekday: number;
  @Field(() => String) @Matches(TIME) start: string;
  @Field(() => Int) @IsInt() durationMin: number;
  @Field(() => ClassSessionMode) @IsEnum(ClassSessionMode) mode: ClassSessionMode;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() room?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.url) url?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() instructor?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.title) title?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.notes) notes?: string | null;
  @Field(() => String, { nullable: true, description: 'مرّة واحدة في تاريخ — الغايب = كل أسبوع' }) @IsOptional() @IsString() once?: string | null;
}
