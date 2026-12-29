import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { SaveClassSessionService } from './save-class-session.service';
import { CLASS_SESSION_LIMITS } from '@academyos/constants';
import { ClassSessionStatus } from '@academyos/enums';

const REASON_MAX = 200;
const MAX_AHEAD_MS = 366 * 86_400_000;

@Injectable()
export class ChangeClassSessionStatusService {
  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    private readonly saveClassSessionService: SaveClassSessionService,
  ) {}

  async cancel(platformId: string, id: string, reason: string): Promise<ClassSessionDocument> {
    const session = await this.saveClassSessionService.find(platformId, id);
    const text = reason.trim().slice(0, REASON_MAX);
    if (!text) throw new BadRequestException('يُرجى كتابة سبب الإلغاء');
    if (session.status === ClassSessionStatus.CANCELLED) throw new BadRequestException('هذه الحصّة ملغاة بالفعل');
    if (session.startsAt.getTime() + session.durationMin * 60_000 < Date.now()) {
      throw new BadRequestException('لا يمكن إلغاء حصّة انتهت');
    }
    session.status = ClassSessionStatus.CANCELLED;
    session.cancelReason = text;
    return session.save();
  }

  async restore(platformId: string, id: string): Promise<ClassSessionDocument> {
    const session = await this.saveClassSessionService.find(platformId, id);
    if (session.status !== ClassSessionStatus.CANCELLED) throw new BadRequestException('هذه الحصّة غير ملغاة');
    if (await this.model.exists({ rescheduledFrom: session._id, deleted: false })) {
      throw new BadRequestException('هذه الحصّة أُجّلت إلى موعد آخر — يُرجى إلغاء البديلة بدلًا من ذلك');
    }
    if (session.startsAt.getTime() < Date.now()) throw new BadRequestException('لا يمكن إرجاع حصّة فات موعدها');
    session.status = ClassSessionStatus.SCHEDULED;
    session.cancelReason = null;
    return session.save();
  }

  async reschedule(platformId: string, id: string, startsAt: Date, reason?: string | null): Promise<ClassSessionDocument> {
    const session = await this.saveClassSessionService.find(platformId, id);
    if (session.status === ClassSessionStatus.CANCELLED) throw new BadRequestException('هذه الحصّة ملغاة بالفعل');
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) {
      throw new BadRequestException('يُرجى اختيار موعد قادم للحصّة البديلة');
    }
    if (startsAt.getTime() - Date.now() > MAX_AHEAD_MS) throw new BadRequestException('ميعاد الحصّة بعد أكثر من سنة');

    const replacement = await this.model.create({
      platform: session.platform,
      title: session.title,
      notes: session.notes,
      course: session.course,
      group: session.group,
      startsAt,
      durationMin: Math.min(session.durationMin, CLASS_SESSION_LIMITS.maxDurationMin),
      mode: session.mode,
      url: session.url,
      meeting: null,
      place: session.place,
      room: session.room,
      remind: session.remind,
      template: session.template,
      templateVersion: session.templateVersion,
      exception: true,
      occurrence: null,
      rescheduledFrom: session._id as Types.ObjectId,
      createdBy: session.createdBy,
    });
    session.status = ClassSessionStatus.CANCELLED;
    session.cancelReason = (reason ?? '').trim().slice(0, REASON_MAX) || 'تأجيل';
    await session.save();
    return replacement;
  }
}
