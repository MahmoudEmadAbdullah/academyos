import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  ChangeClassSessionStatusService,
  ManageRoomsService,
  ManageScheduleTemplatesService,
} from 'src/domains/courses/schedule/services';
import { RoomDocument } from 'src/domains/courses/schedule/schemas/room.schema';
import { ScheduleTemplateDocument } from 'src/domains/courses/schedule/schemas/schedule-template.schema';
import type { ScheduleConflict } from 'src/domains/courses/schedule/utils/schedule-plan.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { CourseScoped, CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiClassSessionSaveResponse,
  ApiRoom,
  ApiRoomsResponse,
  ApiSaveRoomsInput,
  ApiSaveScheduleTemplateInput,
  ApiScheduleConflict,
  ApiScheduleTemplate,
  ApiScheduleTemplatePreview,
  ApiScheduleTemplatePublishResponse,
  ApiScheduleTemplateResponse,
  ApiScheduleTemplatesResponse,
} from './schedule.models';
import { PlatformAction } from '@academyos/enums';

const toApiTemplate = (row: ScheduleTemplateDocument): ApiScheduleTemplate => ({
  _id: String(row._id),
  title: row.title,
  notes: row.notes ?? '',
  course: row.course ? String(row.course) : null,
  group: row.group ? String(row.group) : null,
  mode: row.mode,
  url: row.url,
  place: row.place,
  room: row.room ? String(row.room) : null,
  slots: row.slots.map((slot) => ({ weekday: slot.weekday, start: slot.start, durationMin: slot.durationMin })),
  startsOn: row.startsOn,
  endsOn: row.endsOn,
  holidays: row.holidays ?? [],
  remind: row.remind,
  status: row.status,
  version: row.version,
  publishedAt: row.publishedAt ?? null,
});

const toApiConflict = (row: ScheduleConflict): ApiScheduleConflict => ({
  startsAt: row.startsAt,
  kind: row.kind,
  sessionId: row.session._id,
  sessionTitle: row.session.title,
});

const toApiRoom = (row: RoomDocument): ApiRoom => ({ _id: String(row._id), name: row.name, capacity: row.capacity ?? null });

@Resolver()
export class ScheduleTemplatesResolver {
  constructor(
    private readonly manageScheduleTemplatesService: ManageScheduleTemplatesService,
    private readonly changeClassSessionStatusService: ChangeClassSessionStatusService,
    private readonly manageRoomsService: ManageRoomsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Query(() => ApiScheduleTemplatesResponse, { name: 'scheduleTemplates', description: 'قوالب الجدول الأسبوعي' })
  async scheduleTemplates(@CurrentPlatform() platform: PlatformDocument): Promise<ApiScheduleTemplatesResponse> {
    const rows = await this.manageScheduleTemplatesService.list(String(platform._id));
    return { success: true, message: 'تم جلب قوالب الجدول', templates: rows.map(toApiTemplate) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => ApiScheduleTemplateResponse, { name: 'saveScheduleTemplate', description: 'حفظ قالب الجدول كمسوّدة — الحصص بتتولّد مع النشر' })
  async saveScheduleTemplate(
    @Args('input') input: ApiSaveScheduleTemplateInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiScheduleTemplateResponse> {
    const { id, ...fields } = input;
    const row = await this.manageScheduleTemplatesService.save(String(platform._id), String(userId), id ?? null, {
      ...fields,
      notes: fields.notes ?? null,
      holidays: fields.holidays ?? [],
      remind: fields.remind ?? true,
    });
    return { success: true, message: 'تم حفظ قالب الجدول', template: toApiTemplate(row) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Query(() => ApiScheduleTemplatePreview, { name: 'previewScheduleTemplate', description: 'الحصص اللي هتتعمل لو اتنشر، والتعارضات' })
  async previewScheduleTemplate(
    @Args('id', { type: () => ID }) id: string,
    @Args('from', { type: () => Date, nullable: true }) from: Date | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleTemplatePreview> {
    const { sessions, conflicts } = await this.manageScheduleTemplatesService.preview(String(platform._id), id, from);
    return {
      success: true,
      message: 'تم حساب المعاينة',
      count: sessions.length,
      first: sessions[0]?.startsAt ?? null,
      last: sessions[sessions.length - 1]?.startsAt ?? null,
      upcoming: sessions.slice(0, 20).map((row) => row.startsAt),
      conflicts: conflicts.map(toApiConflict),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => ApiScheduleTemplatePublishResponse, { name: 'publishScheduleTemplate', description: 'نشر القالب — بيولّد حصصه الجاية' })
  async publishScheduleTemplate(
    @Args('id', { type: () => ID }) id: string,
    @Args('from', { type: () => Date, nullable: true, description: '«هذه وما بعدها» — من تاريخ؛ الفاضي = من دلوقتي' }) from: Date | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleTemplatePublishResponse> {
    const result = await this.manageScheduleTemplatesService.publish(String(platform._id), id, from);
    void this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: `تم نشر الجدول — ${result.created} حصّة`,
      created: result.created,
      removed: result.removed,
      conflicts: result.conflicts.map(toApiConflict),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => ApiClassSessionSaveResponse, { name: 'deleteScheduleTemplate', description: 'حذف القالب بحصصه الجاية غير المعدّلة' })
  async deleteScheduleTemplate(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiClassSessionSaveResponse> {
    const count = await this.manageScheduleTemplatesService.remove(String(platform._id), id);
    return { success: true, message: 'تم حذف قالب الجدول', count };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => BaseResponse, { name: 'cancelClassSession', description: 'إلغاء حصّة بسبب — بتفضل في الجدول ملغاة' })
  async cancelClassSession(
    @Args('id', { type: () => ID }) id: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.changeClassSessionStatusService.cancel(String(platform._id), id, reason);
    return { success: true, message: 'تم إلغاء الحصّة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => BaseResponse, { name: 'restoreClassSession', description: 'إرجاع حصّة ملغاة' })
  async restoreClassSession(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument): Promise<BaseResponse> {
    await this.changeClassSessionStatusService.restore(String(platform._id), id);
    return { success: true, message: 'تم إرجاع الحصّة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @CourseScoped('التقييد ضمني: ManageScheduleTemplatesService · SaveClassSessionService.find (currentStaffScope)')
  @Mutation(() => ApiClassSessionSaveResponse, { name: 'rescheduleClassSession', description: 'تأجيل حصّة لموعد جديد — الأصلية بتتلغى والبديلة مربوطة بيها' })
  async rescheduleClassSession(
    @Args('id', { type: () => ID }) id: string,
    @Args('startsAt', { type: () => Date }) startsAt: Date,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiClassSessionSaveResponse> {
    await this.changeClassSessionStatusService.reschedule(String(platform._id), id, startsAt, reason);
    return { success: true, message: 'تم تأجيل الحصّة', count: 1 };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @CourseScoped('القاعات أماكن مش بيانات طلاب — المدرّس بيختار منها قاعة حصّته')
  @Query(() => ApiRoomsResponse, { name: 'rooms', description: 'قاعات المنصّة بترتيبها' })
  async rooms(@CurrentPlatform() platform: PlatformDocument): Promise<ApiRoomsResponse> {
    const rows = await this.manageRoomsService.list(String(platform._id));
    return { success: true, message: 'تم جلب القاعات', rooms: rows.map(toApiRoom) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SETTINGS_WRITE)
  @Mutation(() => ApiRoomsResponse, { name: 'saveRooms', description: 'قايمة القاعات كلها بترتيبها — اللي اتشالت حذف منطقي والحصص بتفضل بمكانها المكتوب' })
  async saveRooms(@Args('input') input: ApiSaveRoomsInput, @CurrentPlatform() platform: PlatformDocument): Promise<ApiRoomsResponse> {
    const rows = await this.manageRoomsService.save(String(platform._id), input.rooms);
    void this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ القاعات', rooms: rows.map(toApiRoom) };
  }
}
