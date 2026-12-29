import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SCHEDULE_TEMPLATE_LIMITS } from 'src/shared/constants';
import { cairoDay, isDay } from 'src/shared/utils/cairo-day.util';
import { courseFilter, currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { FindStudentGroupService } from '../../access/services/find-student-group.service';
import { FindPlatformCourseService } from '../../courses/services/find-platform-course.service';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { ScheduleTemplate, ScheduleTemplateDocument } from '../schemas/schedule-template.schema';
import {
  findConflicts,
  isTime,
  overlappingSlots,
  planSessions,
  PlannedSession,
  ScheduleConflict,
  TemplateSlot,
} from '../utils/schedule-plan.util';
import { ManageRoomsService } from './manage-rooms.service';
import { CLASS_SESSION_LIMITS } from '@academyos/constants';
import { ClassSessionMode, ClassSessionStatus, ScheduleTemplateStatus } from '@academyos/enums';

export interface ScheduleTemplateInput {
  title: string;
  notes?: string | null;
  course?: string | null;
  group?: string | null;
  mode: ClassSessionMode;
  url?: string | null;
  place?: string | null;
  room?: string | null;
  slots: TemplateSlot[];
  startsOn: string;
  endsOn: string;
  holidays?: string[] | null;
  remind?: boolean;
}

export interface TemplatePreview {
  sessions: PlannedSession[];
  conflicts: ScheduleConflict[];
}

const occurrenceOf = (row: { day: string; slot: number }) => `${row.day}#${row.slot}`;
const DAY_MS = 86_400_000;

@Injectable()
export class ManageScheduleTemplatesService {
  constructor(
    @InjectModel(ScheduleTemplate.name) private readonly model: Model<ScheduleTemplateDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly manageRoomsService: ManageRoomsService,
  ) {}

  list(platformId: string): Promise<ScheduleTemplateDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false, ...courseFilter(currentStaffScope()) })
      .sort({ createdAt: -1 })
      .exec();
  }

  async find(platformId: string, id: string): Promise<ScheduleTemplateDocument> {
    const template = Types.ObjectId.isValid(id)
      ? await this.model.findOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId), deleted: false })
      : null;
    if (!template || !inScope(currentStaffScope(), template.course)) throw new NotFoundException('قالب الجدول غير موجود');
    return template;
  }

  async save(platformId: string, userId: string, id: string | null, input: ScheduleTemplateInput): Promise<ScheduleTemplateDocument> {
    const fields = await this.validate(platformId, input);
    if (id) {
      const template = await this.find(platformId, id);
      template.set(fields);
      return template.save();
    }
    return this.model.create({ ...fields, platform: new Types.ObjectId(platformId), createdBy: new Types.ObjectId(userId) });
  }

  async preview(platformId: string, id: string, from?: Date | null): Promise<TemplatePreview> {
    const template = await this.find(platformId, id);
    return this.plan(platformId, template, this.fromOf(from));
  }

  async publish(platformId: string, id: string, from?: Date | null): Promise<{ created: number; removed: number; conflicts: ScheduleConflict[] }> {
    const template = await this.find(platformId, id);
    if (!template.slots.length) throw new BadRequestException('يُرجى إضافة موعد واحد على الأقل في الأسبوع');
    const start = this.fromOf(from);
    const { sessions, conflicts } = await this.plan(platformId, template, start);

    const busy = conflicts.filter((row) => row.kind === 'room');
    if (busy.length) {
      throw new BadRequestException({
        code: 'SCHEDULE_ROOM_BUSY',
        message: `القاعة مشغولة في ${busy.length} موعد — يُرجى اختيار قاعة أخرى أو تعديل المواعيد`,
        details: { conflicts: busy.slice(0, 20).map((row) => ({ startsAt: row.startsAt, title: row.session.title })) },
      });
    }

    const platform = new Types.ObjectId(platformId);
    const version = template.version + 1;
    const removed = await this.sessionModel.updateMany(
      {
        platform,
        template: template._id,
        exception: false,
        status: ClassSessionStatus.SCHEDULED,
        deleted: false,
        startsAt: { $gte: start },
      },
      { $set: { deleted: true } },
    );

    const fields = {
      platform,
      title: template.title,
      notes: template.notes,
      course: template.course,
      group: template.group,
      mode: template.mode,
      url: template.url,
      place: template.place,
      room: template.room,
      remind: template.remind,
      template: template._id,
      templateVersion: version,
      series: String(template._id),
      createdBy: template.createdBy,
    };
    if (sessions.length) {
      await this.sessionModel.insertMany(
        sessions.map((row) => ({ ...fields, startsAt: row.startsAt, durationMin: row.durationMin, occurrence: occurrenceOf(row) })),
      );
    }

    template.version = version;
    template.status = ScheduleTemplateStatus.PUBLISHED;
    template.publishedAt = new Date();
    await template.save();
    return { created: sessions.length, removed: removed.modifiedCount, conflicts };
  }

  async remove(platformId: string, id: string): Promise<number> {
    const template = await this.find(platformId, id);
    const removed = await this.sessionModel.updateMany(
      { platform: template.platform, template: template._id, exception: false, deleted: false, startsAt: { $gte: new Date() } },
      { $set: { deleted: true } },
    );
    template.deleted = true;
    await template.save();
    return removed.modifiedCount;
  }

  private fromOf(from?: Date | null): Date {
    const now = new Date();
    return from && from.getTime() > now.getTime() ? from : now;
  }

  private async plan(platformId: string, template: ScheduleTemplateDocument, from: Date): Promise<TemplatePreview> {
    const platform = new Types.ObjectId(platformId);
    const kept = await this.sessionModel
      .find({
        platform,
        template: template._id,
        deleted: false,
        startsAt: { $gte: new Date(from.getTime() - DAY_MS) },
        $or: [{ exception: true }, { status: ClassSessionStatus.CANCELLED }],
      })
      .select('occurrence')
      .lean();
    const skip = new Set(kept.map((row) => row.occurrence).filter(Boolean));

    const sessions = planSessions({
      startsOn: template.startsOn,
      endsOn: template.endsOn,
      slots: template.slots,
      holidays: template.holidays,
      from,
      max: SCHEDULE_TEMPLATE_LIMITS.maxSessions,
    }).filter((row) => !skip.has(occurrenceOf(row)));
    if (!sessions.length) return { sessions, conflicts: [] };

    const first = sessions[0].startsAt.getTime();
    const last = sessions[sessions.length - 1].startsAt.getTime();
    const target = {
      room: template.room ? String(template.room) : null,
      group: template.group ? String(template.group) : null,
      course: template.course ? String(template.course) : null,
    };
    const or = [
      ...(target.room ? [{ room: template.room }] : []),
      ...(target.group ? [{ group: template.group }] : []),
      ...(target.course ? [{ course: template.course }] : []),
    ];
    if (!or.length) return { sessions, conflicts: [] };

    const existing = await this.sessionModel
      .find({
        platform,
        deleted: false,
        status: { $ne: ClassSessionStatus.CANCELLED },
        $and: [{ $or: [{ template: { $ne: template._id } }, { exception: true }] }, { $or: or }],
        startsAt: { $gte: new Date(first - CLASS_SESSION_LIMITS.maxDurationMin * 60_000), $lte: new Date(last + DAY_MS) },
      })
      .select('title startsAt durationMin room group course')
      .lean();

    return {
      sessions,
      conflicts: findConflicts(
        sessions,
        existing.map((row) => ({
          _id: String(row._id),
          title: row.title,
          startsAt: row.startsAt,
          durationMin: row.durationMin,
          room: row.room ? String(row.room) : null,
          group: row.group ? String(row.group) : null,
          course: row.course ? String(row.course) : null,
        })),
        target,
      ),
    };
  }

  private async validate(platformId: string, input: ScheduleTemplateInput) {
    const title = input.title.trim();
    if (!title || title.length > SCHEDULE_TEMPLATE_LIMITS.title) {
      throw new BadRequestException(`عنوان الجدول مطلوب وبحدّ أقصى ${SCHEDULE_TEMPLATE_LIMITS.title} حرفًا`);
    }
    const notes = (input.notes ?? '').trim().slice(0, CLASS_SESSION_LIMITS.notes);

    if (!input.slots.length || input.slots.length > SCHEDULE_TEMPLATE_LIMITS.slots) {
      throw new BadRequestException(`يُرجى إضافة من موعد إلى ${SCHEDULE_TEMPLATE_LIMITS.slots} موعدًا في الأسبوع`);
    }
    const slots = input.slots.map((slot) => {
      const duration = Math.floor(slot.durationMin);
      if (!Number.isInteger(slot.weekday) || slot.weekday < 0 || slot.weekday > 6 || !isTime(slot.start)) {
        throw new BadRequestException('يُرجى اختيار اليوم والساعة لكل موعد');
      }
      if (!(duration >= CLASS_SESSION_LIMITS.minDurationMin && duration <= CLASS_SESSION_LIMITS.maxDurationMin)) {
        throw new BadRequestException('مدّة الحصّة من ربع ساعة إلى عشر ساعات');
      }
      return { weekday: slot.weekday, start: slot.start, durationMin: duration };
    });
    if (overlappingSlots(slots)) throw new BadRequestException('يوجد موعدان متداخلان في اليوم نفسه');

    if (!isDay(input.startsOn) || !isDay(input.endsOn) || input.endsOn < input.startsOn) {
      throw new BadRequestException('يُرجى تحديد بداية الفترة ونهايتها');
    }
    const days = (Date.parse(`${input.endsOn}T00:00:00Z`) - Date.parse(`${input.startsOn}T00:00:00Z`)) / DAY_MS;
    if (days > SCHEDULE_TEMPLATE_LIMITS.maxDays) throw new BadRequestException('أقصى مدّة للجدول سنة واحدة');
    if (input.endsOn < cairoDay(new Date())) throw new BadRequestException('نهاية الفترة في وقت مضى');

    const holidays = [...new Set((input.holidays ?? []).filter(isDay))].sort();
    if (holidays.length > SCHEDULE_TEMPLATE_LIMITS.holidays) throw new BadRequestException('عدد العطلات أكبر من المسموح');

    if (!input.course && currentStaffScope()) throw new BadRequestException('يُرجى اختيار الكورس');
    const course = input.course ? ((await this.findPlatformCourseService.execute(platformId, input.course))._id as Types.ObjectId) : null;
    const group = input.group ? ((await this.findStudentGroupService.execute(platformId, input.group))._id as Types.ObjectId) : null;

    let url: string | null = null;
    let place: string | null = null;
    let location: { room: Types.ObjectId | null } = { room: null };
    if (input.mode === ClassSessionMode.ONLINE) {
      url = (input.url ?? '').trim();
      if (!url || url.length > CLASS_SESSION_LIMITS.url || !/^https?:\/\/[^\s]+$/i.test(url)) {
        throw new BadRequestException('يُرجى إدخال رابط صحيح للحصّة يبدأ بـ https://');
      }
    } else if (input.mode === ClassSessionMode.IN_PERSON) {
      const resolved = await this.manageRoomsService.resolve(platformId, input.room);
      location = { room: resolved.room };
      place = (input.place ?? '').trim() || resolved.place;
      if (!place || place.length > CLASS_SESSION_LIMITS.place) {
        throw new BadRequestException(`يُرجى إدخال مكان الحصّة بحدّ أقصى ${CLASS_SESSION_LIMITS.place} حرفًا`);
      }
    } else {
      throw new BadRequestException('يُرجى اختيار نوع الحصّة');
    }

    return {
      title,
      notes,
      course,
      group,
      mode: input.mode,
      url,
      place,
      ...location,
      slots,
      startsOn: input.startsOn,
      endsOn: input.endsOn,
      holidays,
      remind: input.remind ?? true,
    };
  }
}
