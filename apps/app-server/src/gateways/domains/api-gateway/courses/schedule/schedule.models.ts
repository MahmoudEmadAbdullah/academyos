import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { SCHEDULE_TEMPLATE_LIMITS } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CLASS_SESSION_LIMITS, ROOM_LIMITS } from '@academyos/constants';
import {
  ClassSessionMode,
  ClassSessionStatus,
  MeetingProvider,
  ScheduleItemKind,
  ScheduleTemplateStatus,
} from '@academyos/enums';

registerEnumType(ClassSessionMode, { name: 'ApiClassSessionMode' });
registerEnumType(MeetingProvider, { name: 'ApiMeetingProvider' });
registerEnumType(ClassSessionStatus, { name: 'ApiClassSessionStatus' });
registerEnumType(ScheduleTemplateStatus, { name: 'ApiScheduleTemplateStatus' });

registerEnumType(ScheduleItemKind, { name: 'ApiScheduleItemKind' });

@ObjectType('ApiClassSessionRef')
export class ApiClassSessionRef {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true, description: 'slug للكورس · لون للمجموعة' }) extra: string | null;
}

@ObjectType('ApiClassSession')
export class ApiClassSession {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) notes: string;
  @Field(() => ApiClassSessionRef, { nullable: true }) course: ApiClassSessionRef | null;
  @Field(() => ApiClassSessionRef, { nullable: true }) group: ApiClassSessionRef | null;
  @Field(() => ApiClassSessionRef, { nullable: true, description: 'المدرّس من لوحة الجدول — الغايب = الرئيسي للكورس' }) instructor: ApiClassSessionRef | null;
  @Field(() => Date) startsAt: Date;
  @Field(() => Int) durationMin: number;
  @Field(() => ClassSessionMode) mode: ClassSessionMode;
  @Field(() => String, { nullable: true }) url: string | null;
  @Field(() => MeetingProvider, { nullable: true, description: 'الاجتماع اتعمل على حساب المدرّس المربوط — فاضي = رابط بإيده' })
  meetingProvider: MeetingProvider | null;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => Boolean, { description: 'جزء من تكرار أسبوعي' }) repeating: boolean;
  @Field(() => Boolean) remind: boolean;
  @Field(() => Date, { nullable: true }) remindedAt: Date | null;
  @Field(() => ClassSessionStatus) status: ClassSessionStatus;
  @Field(() => String, { nullable: true }) cancelReason: string | null;
  @Field(() => ID, { nullable: true, description: 'قالب الجدول اللي ولّدها' }) template: string | null;
  @Field(() => Boolean, { description: 'من قالب واتعدّلت لوحدها — إعادة النشر مابتلمسهاش' }) exception: boolean;
  @Field(() => ID, { nullable: true, description: 'بديلة لحصّة اتأجّلت' }) rescheduledFrom: string | null;
  @Field(() => ID, { nullable: true }) room: string | null;
}

@ObjectType('ApiClassSessionsResponse')
export class ApiClassSessionsResponse extends BaseResponse {
  @Field(() => [ApiClassSession]) sessions: ApiClassSession[];
}

@ObjectType('ApiClassSessionSaveResponse')
export class ApiClassSessionSaveResponse extends BaseResponse {
  @Field(() => Int, { description: 'عدد الحصص اللي اتكتبت (التكرار)' }) count: number;
}

@InputType('ApiSaveClassSessionInput')
export class ApiSaveClassSessionInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = حصّة جديدة' }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(CLASS_SESSION_LIMITS.title) title: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.notes) notes?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => Date) @Type(() => Date) @IsDate() startsAt: Date;
  @Field(() => Int) @IsInt() @Min(CLASS_SESSION_LIMITS.minDurationMin) @Max(CLASS_SESSION_LIMITS.maxDurationMin) durationMin: number;
  @Field(() => ClassSessionMode) @IsEnum(ClassSessionMode) mode: ClassSessionMode;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.url) url?: string | null;
  @Field(() => MeetingProvider, { nullable: true, description: 'أونلاين بس — يعمل الاجتماع على الحساب المربوط بدل `url`' })
  @IsOptional() @IsEnum(MeetingProvider) meetingProvider?: MeetingProvider | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.place) place?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() room?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() remind?: boolean | null;
  @Field(() => Int, { nullable: true, description: 'للجديدة بس — تكرار أسبوعي بنفس الساعة' })
  @IsOptional() @IsInt() @Min(1) @Max(CLASS_SESSION_LIMITS.maxRepeatWeeks) repeatWeeks?: number | null;
}

@ObjectType('ApiScheduleItem')
export class ApiScheduleItem {
  @Field(() => ScheduleItemKind) kind: ScheduleItemKind;
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => String, { nullable: true, description: 'اسم المدرّس (من لوحة الجدول)' }) instructorName: string | null;
  @Field(() => ClassSessionMode, { nullable: true }) mode: ClassSessionMode | null;
  @Field(() => String, { nullable: true }) url: string | null;
  @Field(() => MeetingProvider, { nullable: true }) meetingProvider: MeetingProvider | null;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => String, { nullable: true }) notes: string | null;
  @Field(() => Boolean, { description: 'حصّة اتلغت — بتفضل في «جدولي» بسببها ومن غير رابط' }) cancelled: boolean;
  @Field(() => String, { nullable: true }) cancelReason: string | null;
  @Field(() => String, { nullable: true, description: 'حضور الطالب في الحصّة (present · late · absent · excused) — null = مالوش سجلّ' })
  attendance: string | null;
}

@ObjectType('ApiMyScheduleResponse')
export class ApiMyScheduleResponse extends BaseResponse {
  @Field(() => [ApiScheduleItem], { description: 'بالترتيب الزمني' }) items: ApiScheduleItem[];
  @Field(() => Date, { description: 'ساعة السيرفر — «الآن» في التقويم' }) now: Date;
}

@ObjectType('ApiScheduleSlot')
@InputType('ApiScheduleSlotInput')
export class ApiScheduleSlot {
  @Field(() => Int, { description: '٠ الأحد … ٦ السبت' }) @IsInt() @Min(0) @Max(6) weekday: number;
  @Field(() => String, { description: '`HH:mm` بتوقيت القاهرة' }) @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) start: string;
  @Field(() => Int) @IsInt() @Min(CLASS_SESSION_LIMITS.minDurationMin) @Max(CLASS_SESSION_LIMITS.maxDurationMin) durationMin: number;
}

@ObjectType('ApiScheduleTemplate')
export class ApiScheduleTemplate {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) notes: string;
  @Field(() => ID, { nullable: true }) course: string | null;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => ClassSessionMode) mode: ClassSessionMode;
  @Field(() => String, { nullable: true }) url: string | null;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => ID, { nullable: true }) room: string | null;
  @Field(() => [ApiScheduleSlot]) slots: ApiScheduleSlot[];
  @Field(() => String) startsOn: string;
  @Field(() => String) endsOn: string;
  @Field(() => [String]) holidays: string[];
  @Field(() => Boolean) remind: boolean;
  @Field(() => ScheduleTemplateStatus) status: ScheduleTemplateStatus;
  @Field(() => Int) version: number;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
}

@ObjectType('ApiScheduleTemplatesResponse')
export class ApiScheduleTemplatesResponse extends BaseResponse {
  @Field(() => [ApiScheduleTemplate]) templates: ApiScheduleTemplate[];
}

@ObjectType('ApiScheduleTemplateResponse')
export class ApiScheduleTemplateResponse extends BaseResponse {
  @Field(() => ApiScheduleTemplate) template: ApiScheduleTemplate;
}

@InputType('ApiSaveScheduleTemplateInput')
export class ApiSaveScheduleTemplateInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(SCHEDULE_TEMPLATE_LIMITS.title) title: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.notes) notes?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => ClassSessionMode) @IsEnum(ClassSessionMode) mode: ClassSessionMode;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.url) url?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CLASS_SESSION_LIMITS.place) place?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() room?: string | null;
  @Field(() => [ApiScheduleSlot]) @IsArray() @ArrayMaxSize(SCHEDULE_TEMPLATE_LIMITS.slots) @ValidateNested({ each: true }) @Type(() => ApiScheduleSlot)
  slots: ApiScheduleSlot[];
  @Field(() => String, { description: '`YYYY-MM-DD`' }) @IsString() startsOn: string;
  @Field(() => String, { description: '`YYYY-MM-DD`' }) @IsString() endsOn: string;
  @Field(() => [String], { nullable: true }) @IsOptional() @IsArray() @ArrayMaxSize(SCHEDULE_TEMPLATE_LIMITS.holidays) @IsString({ each: true })
  holidays?: string[] | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() remind?: boolean | null;
}

@ObjectType('ApiScheduleConflict')
export class ApiScheduleConflict {
  @Field(() => Date) startsAt: Date;
  @Field(() => String, { description: '`room` القاعة مشغولة (بيمنع النشر) · `group` المجموعة · `course` المدرّس في حصّتين' }) kind: string;
  @Field(() => ID) sessionId: string;
  @Field(() => String) sessionTitle: string;
}

@ObjectType('ApiScheduleTemplatePreview')
export class ApiScheduleTemplatePreview extends BaseResponse {
  @Field(() => Int) count: number;
  @Field(() => Date, { nullable: true }) first: Date | null;
  @Field(() => Date, { nullable: true }) last: Date | null;
  @Field(() => [Date], { description: 'أول ٢٠ موعد للمعاينة' }) upcoming: Date[];
  @Field(() => [ApiScheduleConflict]) conflicts: ApiScheduleConflict[];
}

@ObjectType('ApiScheduleTemplatePublishResponse')
export class ApiScheduleTemplatePublishResponse extends BaseResponse {
  @Field(() => Int) created: number;
  @Field(() => Int) removed: number;
  @Field(() => [ApiScheduleConflict]) conflicts: ApiScheduleConflict[];
}

@ObjectType('ApiRoom')
export class ApiRoom {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => Int, { nullable: true }) capacity: number | null;
}

@ObjectType('ApiRoomsResponse')
export class ApiRoomsResponse extends BaseResponse {
  @Field(() => [ApiRoom]) rooms: ApiRoom[];
}

@InputType('ApiRoomInput')
export class ApiRoomInput {
  @Field(() => ID, { nullable: true, description: 'القاعة الموجودة بتحتفظ بمعرّفها' }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(ROOM_LIMITS.name) name: string;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) capacity?: number | null;
}

@InputType('ApiSaveRoomsInput')
export class ApiSaveRoomsInput {
  @Field(() => [ApiRoomInput], { description: 'القايمة كلها بترتيبها — اللي مش فيها بتتشال (حذف منطقي)' })
  @IsArray() @ArrayMaxSize(ROOM_LIMITS.perPlatform) @ValidateNested({ each: true }) @Type(() => ApiRoomInput)
  rooms: ApiRoomInput[];
}
