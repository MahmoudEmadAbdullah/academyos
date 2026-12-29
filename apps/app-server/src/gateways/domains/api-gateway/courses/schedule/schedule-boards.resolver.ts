import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ManageScheduleBoardsService } from 'src/domains/courses/schedule/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { ScheduleBoardDocument } from 'src/domains/courses/schedule/schemas/schedule-board.schema';
import type { BoardIssue } from 'src/domains/courses/schedule/utils/board.util';
import { academicYearOf, termState } from 'src/domains/courses/schedule/utils/schedule-term.util';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  ApiCreateScheduleTermInput,
  ApiSaveScheduleBoardInput,
  ApiScheduleTermsResponse,
  ApiScheduleBoard,
  ApiScheduleBoardCheck,
  ApiScheduleBoardEntryInput,
  ApiScheduleBoardIssue,
  ApiScheduleBoardPublishResponse,
  ApiScheduleBoardResponse,
} from './schedule-board.models';
import { PlatformAction } from '@academyos/enums';

export const toApiIssue = (row: BoardIssue): ApiScheduleBoardIssue => ({
  kind: row.kind,
  severity: row.severity,
  otherId: row.other?.id ?? null,
  otherTitle: row.other?.title ?? null,
  otherWeekday: row.other?.weekday ?? null,
  otherStart: row.other?.start ?? null,
  otherDurationMin: row.other?.durationMin ?? null,
});

const toApiBoard = (row: ScheduleBoardDocument, problems: { entry: string; issues: BoardIssue[] }[]): ApiScheduleBoard => ({
  _id: String(row._id),
  name: row.name ?? '',
  state: termState(row, cairoDay(new Date())),
  academicYear: academicYearOf(row.startsOn ?? null),
  readOnly: termState(row, cairoDay(new Date())) === 'ended',
  settings: {
    workDays: row.settings.workDays,
    dayStart: row.settings.dayStart,
    dayEnd: row.settings.dayEnd,
    step: row.settings.step,
    defaultDurationMin: row.settings.defaultDurationMin,
    gapMin: row.settings.gapMin,
    breaks: row.settings.breaks.map((item) => ({ start: item.start, end: item.end })),
  },
  colorBy: row.colorBy,
  entries: row.entries.map((entry) => ({
    _id: String(entry._id),
    weekday: entry.weekday,
    start: entry.start,
    durationMin: entry.durationMin,
    mode: entry.mode,
    room: entry.room ? String(entry.room) : null,
    url: entry.url ?? null,
    course: entry.course ? String(entry.course) : null,
    instructor: entry.instructor ? String(entry.instructor) : null,
    group: entry.group ? String(entry.group) : null,
    title: entry.title,
    notes: entry.notes ?? '',
    once: entry.once ?? null,
  })),
  demand: (row.demand ?? []).map((item) => ({ course: String(item.course), group: item.group ? String(item.group) : null, sessions: item.sessions })),
  startsOn: row.startsOn ?? null,
  endsOn: row.endsOn ?? null,
  holidays: row.holidays ?? [],
  remind: row.remind,
  status: row.status,
  dirty: row.dirty,
  version: row.version,
  publishedAt: row.publishedAt ?? null,
  revision: row.revision,
  problems: problems.map((item) => ({ entry: item.entry, issues: item.issues.map(toApiIssue) })),
});

@Resolver()
export class ScheduleBoardsResolver {
  constructor(
    private readonly manageScheduleBoardsService: ManageScheduleBoardsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  private async present(platformId: string, board: ScheduleBoardDocument) {
    return toApiBoard(board, await this.manageScheduleBoardsService.problems(platformId, board));
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @Query(() => ApiScheduleBoardResponse, {
    name: 'scheduleBoard',
    description: 'لوحة جدول المنصّة — `board` = ترم بعينه، والغايب = الجاري أو أقرب قادم (ومنصّة مالهاش ترم بتتعمل لها لوحة)',
  })
  async scheduleBoard(
    @Args('board', { type: () => ID, nullable: true }) board: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiScheduleBoardResponse> {
    const row = await this.manageScheduleBoardsService.open(String(platform._id), String(userId), board ?? null);
    return { success: true, message: 'تم جلب الجدول', board: await this.present(String(platform._id), row), warnings: [] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @Query(() => ApiScheduleTermsResponse, { name: 'scheduleTerms', description: '«سجلّ الجداول»: ترمات المنصّة، والسنة الدراسية فلتر على البداية' })
  async scheduleTerms(
    @Args('year', { type: () => String, nullable: true }) year: string | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleTermsResponse> {
    const [rows, years] = await Promise.all([
      this.manageScheduleBoardsService.terms(String(platform._id), { year }),
      this.manageScheduleBoardsService.termYears(String(platform._id)),
    ]);
    const today = cairoDay(new Date());
    return {
      success: true,
      message: 'تم جلب الجداول',
      years,
      terms: rows.map(({ board, ...counts }) => ({
        _id: String(board._id),
        name: board.name ?? '',
        startsOn: board.startsOn ?? null,
        endsOn: board.endsOn ?? null,
        state: termState(board, today),
        academicYear: academicYearOf(board.startsOn ?? null),
        status: board.status,
        dirty: board.dirty,
        publishedAt: board.publishedAt ?? null,
        ...counts,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => ApiScheduleBoardResponse, { name: 'createScheduleTerm', description: 'ترم جديد — اختياريًّا منسوخ من ترم سابق (من غير نشر)' })
  async createScheduleTerm(
    @Args('input') input: ApiCreateScheduleTermInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiScheduleBoardResponse> {
    const row = await this.manageScheduleBoardsService.createTerm(String(platform._id), String(userId), {
      name: input.name,
      startsOn: input.startsOn,
      endsOn: input.endsOn,
      copyFrom: input.copyFrom ?? null,
    });
    return { success: true, message: 'تم إنشاء الترم', board: await this.present(String(platform._id), row), warnings: [] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => BaseResponse, { name: 'deleteScheduleTerm', description: 'حذف ترم لم يُنشر أبدًا — المنشور يبقى في السجلّ' })
  async deleteScheduleTerm(@Args('board', { type: () => ID }) board: string, @CurrentPlatform() platform: PlatformDocument): Promise<BaseResponse> {
    await this.manageScheduleBoardsService.deleteTerm(String(platform._id), board);
    return { success: true, message: 'تم حذف الترم' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @Query(() => ApiScheduleBoardCheck, { name: 'checkScheduleEntry', description: 'فحص حصّة على اللوحة من غير حفظ — التعارضات وأقرب الأماكن المتاحة' })
  async checkScheduleEntry(
    @Args('board', { type: () => ID }) board: string,
    @Args('entry', { type: () => ID, nullable: true }) entry: string | null,
    @Args('input') input: ApiScheduleBoardEntryInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleBoardCheck> {
    const result = await this.manageScheduleBoardsService.check(String(platform._id), board, entry ?? null, input);
    return { success: true, message: 'تم الفحص', issues: result.issues.map(toApiIssue), suggestions: result.suggestions };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => ApiScheduleBoardResponse, { name: 'saveScheduleBoard', description: 'إعداد اللوحة: أيام العمل والساعات والتجزئة والاستراحات واللون والترم' })
  async saveScheduleBoard(
    @Args('board', { type: () => ID }) board: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('input') input: ApiSaveScheduleBoardInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleBoardResponse> {
    const row = await this.manageScheduleBoardsService.saveSettings(String(platform._id), board, revision, input);
    return { success: true, message: 'تم حفظ إعداد الجدول', board: await this.present(String(platform._id), row), warnings: [] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => ApiScheduleBoardResponse, { name: 'saveScheduleEntry', description: 'إضافة حصّة للوحة أو تعديلها (نقل، مدّة) — الممنوع بيرجع SCHEDULE_CONFLICT' })
  async saveScheduleEntry(
    @Args('board', { type: () => ID }) board: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('entry', { type: () => ID, nullable: true }) entry: string | null,
    @Args('input') input: ApiScheduleBoardEntryInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleBoardResponse> {
    const result = await this.manageScheduleBoardsService.saveEntry(String(platform._id), board, revision, entry ?? null, input);
    return {
      success: true,
      message: 'تم حفظ الحصّة',
      board: await this.present(String(platform._id), result.board),
      warnings: result.warnings.map(toApiIssue),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => ApiScheduleBoardResponse, { name: 'deleteScheduleEntry', description: 'حذف حصّة من اللوحة (الحصص المنشورة بتتشال مع النشر التالي)' })
  async deleteScheduleEntry(
    @Args('board', { type: () => ID }) board: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('entry', { type: () => ID }) entry: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleBoardResponse> {
    const row = await this.manageScheduleBoardsService.deleteEntry(String(platform._id), board, revision, entry);
    return { success: true, message: 'تم حذف الحصّة', board: await this.present(String(platform._id), row), warnings: [] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_MANAGE)
  @Mutation(() => ApiScheduleBoardPublishResponse, { name: 'publishScheduleBoard', description: 'نشر اللوحة — بتولّد حصص الترم وتستبدل الجاية غير المعدّلة' })
  async publishScheduleBoard(
    @Args('board', { type: () => ID }) board: string,
    @Args('revision', { type: () => Int }) revision: number,
    @Args('from', { type: () => Date, nullable: true }) from: Date | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiScheduleBoardPublishResponse> {
    const result = await this.manageScheduleBoardsService.publish(String(platform._id), board, revision, from);
    void this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: `تم نشر الجدول — ${result.created} حصّة`,
      board: await this.present(String(platform._id), result.board),
      created: result.created,
      removed: result.removed,
    };
  }
}
