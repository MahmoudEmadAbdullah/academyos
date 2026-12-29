import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { ScheduleMeetingsService } from 'src/domains/apps/meetings/services';
import { FindStudentGroupService } from '../../access/services';
import { FindPlatformCourseService } from '../../courses/services';
import { ManageRoomsService } from './manage-rooms.service';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { weeklyOccurrences } from '../utils/session-audience.util';
import { CLASS_SESSION_LIMITS } from '@academyos/constants';
import { ClassSessionMode, MeetingProvider } from '@academyos/enums';

export interface ClassSessionInput {
  title: string;
  notes?: string | null;
  course?: string | null;
  group?: string | null;
  startsAt: Date;
  durationMin: number;
  mode: ClassSessionMode;
  url?: string | null;
  place?: string | null;
  remind?: boolean;
  room?: string | null;
  meetingProvider?: MeetingProvider | null;
}

const MAX_AHEAD_MS = 366 * 86_400_000;
const PAST_GRACE_MS = 10 * 60_000;

@Injectable()
export class SaveClassSessionService {
  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly scheduleMeetingsService: ScheduleMeetingsService,
    private readonly manageRoomsService: ManageRoomsService,
  ) {}

  async create(platformId: string, userId: string, input: ClassSessionInput, repeatWeeks = 1): Promise<ClassSessionDocument[]> {
    const fields = await this.validate(platformId, input);
    if (fields.startsAt.getTime() < Date.now() - PAST_GRACE_MS) {
      throw new BadRequestException('لا يمكن إضافة حصّة في وقت مضى');
    }
    const weeks = Math.floor(repeatWeeks);
    if (!(weeks >= 1 && weeks <= CLASS_SESSION_LIMITS.maxRepeatWeeks)) {
      throw new BadRequestException(`التكرار من أسبوع إلى ${CLASS_SESSION_LIMITS.maxRepeatWeeks} أسبوعًا`);
    }

    const series = weeks > 1 ? randomUUID() : null;
    const platform = new Types.ObjectId(platformId);
    const { meetingProvider, ...rest } = fields;
    const occurrences = weeklyOccurrences(rest.startsAt, weeks);
    const meetings = meetingProvider
      ? await this.scheduleMeetingsService.create(
          platformId,
          meetingProvider,
          occurrences.map((startsAt) => ({ title: rest.title, notes: rest.notes, startsAt, durationMin: rest.durationMin })),
        )
      : null;

    try {
      return (await this.model.insertMany(
        occurrences.map((startsAt, index) => ({
          ...rest,
          startsAt,
          url: meetings ? meetings[index].joinUrl : rest.url,
          meeting: meetings && meetingProvider ? { provider: meetingProvider, externalId: meetings[index].externalId } : null,
          platform,
          series,
          createdBy: new Types.ObjectId(userId),
        })),
      )) as unknown as ClassSessionDocument[];
    } catch (error) {
      if (meetings && meetingProvider) {
        await this.scheduleMeetingsService.remove(platformId, meetings.map((meeting) => ({ provider: meetingProvider, externalId: meeting.externalId })));
      }
      throw error;
    }
  }

  async update(platformId: string, id: string, input: ClassSessionInput): Promise<ClassSessionDocument> {
    const session = await this.find(platformId, id);
    const { meetingProvider, ...fields } = await this.validate(platformId, input);
    const moved = session.startsAt.getTime() !== fields.startsAt.getTime();
    if (session.template) session.exception = true;
    const previous = session.meeting ? { provider: session.meeting.provider, externalId: session.meeting.externalId } : null;
    const meetingFields = { title: fields.title, notes: fields.notes, startsAt: fields.startsAt, durationMin: fields.durationMin };

    if (previous && meetingProvider === previous.provider) {
      const changed = moved || session.durationMin !== fields.durationMin || session.title !== fields.title || session.notes !== fields.notes;
      session.set({ ...fields, url: session.url, ...(moved ? { remindedAt: null } : {}) });
      const saved = await session.save();
      if (changed) await this.scheduleMeetingsService.update(platformId, previous, meetingFields);
      return saved;
    }

    const created = meetingProvider ? (await this.scheduleMeetingsService.create(platformId, meetingProvider, [meetingFields]))[0] : null;
    session.set({
      ...fields,
      ...(created && meetingProvider ? { url: created.joinUrl, meeting: { provider: meetingProvider, externalId: created.externalId } } : { meeting: null }),
      ...(moved ? { remindedAt: null } : {}),
    });
    let saved: ClassSessionDocument;
    try {
      saved = await session.save();
    } catch (error) {
      if (created && meetingProvider) await this.scheduleMeetingsService.remove(platformId, [{ provider: meetingProvider, externalId: created.externalId }]);
      throw error;
    }
    if (previous) this.scheduleMeetingsService.remove(platformId, [previous]).catch(() => undefined);
    return saved;
  }

  async find(platformId: string, id: string): Promise<ClassSessionDocument> {
    const session = Types.ObjectId.isValid(id)
      ? await this.model.findOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId), deleted: false })
      : null;
    if (!session || !inScope(currentStaffScope(), session.course)) throw new NotFoundException('الحصّة غير موجودة');
    return session;
  }

  private async validate(platformId: string, input: ClassSessionInput) {
    const title = input.title.trim();
    if (!title || title.length > CLASS_SESSION_LIMITS.title) {
      throw new BadRequestException(`عنوان الحصّة مطلوب وبحدّ أقصى ${CLASS_SESSION_LIMITS.title} حرفًا`);
    }
    const notes = (input.notes ?? '').trim();
    if (notes.length > CLASS_SESSION_LIMITS.notes) throw new BadRequestException(`أقصى طول للملاحظات ${CLASS_SESSION_LIMITS.notes} حرف`);

    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('يُرجى تحديد ميعاد الحصّة');
    if (startsAt.getTime() - Date.now() > MAX_AHEAD_MS) throw new BadRequestException('ميعاد الحصّة بعد أكثر من سنة');

    const duration = Math.floor(input.durationMin);
    if (!(duration >= CLASS_SESSION_LIMITS.minDurationMin && duration <= CLASS_SESSION_LIMITS.maxDurationMin)) {
      throw new BadRequestException('مدّة الحصّة من ربع ساعة إلى عشر ساعات');
    }

    let url: string | null = null;
    let place: string | null = null;
    let location: { room: Types.ObjectId | null } = { room: null };
    const meetingProvider = input.mode === ClassSessionMode.ONLINE ? (input.meetingProvider ?? null) : null;
    if (meetingProvider) {
      if (!Object.values(MeetingProvider).includes(meetingProvider)) throw new BadRequestException('اختيار غير صالح');
    } else if (input.mode === ClassSessionMode.ONLINE) {
      url = (input.url ?? '').trim();
      if (!url || url.length > CLASS_SESSION_LIMITS.url || !/^https?:\/\/[^\s]+$/i.test(url)) {
        throw new BadRequestException('يُرجى إدخال رابط صحيح للحصّة يبدأ بـ https://');
      }
    } else if (input.mode === ClassSessionMode.IN_PERSON) {
      const resolved = await this.manageRoomsService.resolve(platformId, input.room);
      location = { room: resolved.room };
      place = (input.place ?? '').trim() || resolved.place || '';
      if (!place || place.length > CLASS_SESSION_LIMITS.place) {
        throw new BadRequestException(`يُرجى إدخال مكان الحصّة بحدّ أقصى ${CLASS_SESSION_LIMITS.place} حرفًا`);
      }
    } else {
      throw new BadRequestException('يُرجى اختيار نوع الحصّة');
    }

    if (!input.course && currentStaffScope()) throw new BadRequestException('يُرجى اختيار الكورس');
    const course = input.course
      ? ((await this.findPlatformCourseService.execute(platformId, input.course))._id as Types.ObjectId)
      : null;
    const group = input.group
      ? ((await this.findStudentGroupService.execute(platformId, input.group))._id as Types.ObjectId)
      : null;

    return {
      title,
      notes,
      course,
      group,
      startsAt,
      durationMin: duration,
      mode: input.mode,
      url,
      place,
      ...location,
      remind: input.remind ?? true,
      meetingProvider,
    };
  }
}
