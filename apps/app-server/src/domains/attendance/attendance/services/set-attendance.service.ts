import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { SaveClassSessionService } from 'src/domains/courses/schedule/services';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { FindSessionRosterService } from './find-session-roster.service';
import { AttendanceSource, AttendanceStatus, ClassSessionStatus } from '@academyos/enums';

const REASON_MAX = 200;
const MANUAL_FIRST_MARK = 'تسجيل يدوي من الكشف';

@Injectable()
export class SetAttendanceService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly saveClassSessionService: SaveClassSessionService,
    private readonly findSessionRosterService: FindSessionRosterService,
  ) {}

  async execute(input: {
    platformId: string;
    sessionId: string;
    students: string[];
    status: AttendanceStatus;
    reason: string;
    by: string;
    now?: number;
  }): Promise<number> {
    const now = input.now ?? Date.now();
    const typed = input.reason.trim().slice(0, REASON_MAX);
    if (!Object.values(AttendanceStatus).includes(input.status)) throw new BadRequestException('حالة الحضور غير صحيحة');

    const session = await this.saveClassSessionService.find(input.platformId, input.sessionId);
    if (session.status === ClassSessionStatus.CANCELLED) throw new BadRequestException('هذه الحصّة ملغاة');
    if (session.startsAt.getTime() > now + 60 * 60_000) throw new BadRequestException('لا يمكن تسجيل الحضور لحصّة لم تبدأ بعد');

    const students = [...new Set(input.students)].filter((id) => Types.ObjectId.isValid(id));
    if (!students.length) throw new BadRequestException('يُرجى اختيار طالب واحد على الأقل');
    const [roster, recorded] = await Promise.all([
      this.findSessionRosterService.execute(session),
      this.model.find({ session: session._id, platformAccount: { $in: students.map((id) => new Types.ObjectId(id)) } }).lean(),
    ]);
    const allowed = new Set([...roster, ...recorded.map((row) => String(row.platformAccount))]);
    if (!session.group && !session.course) {
      const active = await this.accountModel
        .find({ _id: { $in: students.map((id) => new Types.ObjectId(id)) }, platform: session.platform, deleted: false })
        .distinct('_id');
      active.forEach((id) => allowed.add(String(id)));
    }
    if (students.some((id) => !allowed.has(id))) throw new NotFoundException('الطالب غير موجود في كشف هذه الحصّة');

    const previous = new Map(recorded.map((row) => [String(row.platformAccount), row.status]));
    const changing = students.some((id) => previous.has(id) && previous.get(id) !== input.status);
    if (changing && !typed) throw new BadRequestException('يُرجى كتابة سبب التعديل');
    const reason = typed || MANUAL_FIRST_MARK;
    const at = new Date(now);
    const late = Math.max(0, Math.floor((now - session.startsAt.getTime()) / 60_000));
    await this.model.bulkWrite(
      students.map((id) => ({
        updateOne: {
          filter: { session: session._id, platformAccount: new Types.ObjectId(id) },
          update: {
            $set: { status: input.status, ...(input.status === AttendanceStatus.LATE ? {} : { lateMinutes: 0 }) },
            ...(input.status === AttendanceStatus.LATE ? { $max: { lateMinutes: Math.min(late, session.durationMin) } } : {}),
            $setOnInsert: {
              platform: session.platform,
              source: AttendanceSource.MANUAL,
              checkedInAt: input.status === AttendanceStatus.PRESENT || input.status === AttendanceStatus.LATE ? at : null,
            },
            $push: { edits: { at, by: new Types.ObjectId(input.by), from: previous.get(id) ?? null, to: input.status, reason } },
          },
          upsert: true,
        },
      })),
    );
    this.note(session, students, previous, input.status, typed);
    if (!session.attendanceOpenedAt) {
      await this.sessionModel.updateOne({ _id: session._id, attendanceOpenedAt: null }, { $set: { attendanceOpenedAt: at } });
    }
    return students.length;
  }

  private note(
    session: ClassSessionDocument,
    students: string[],
    previous: Map<string, AttendanceStatus>,
    status: AttendanceStatus,
    reason: string,
  ): void {
    const context = `${session.title} · ${cairoDay(session.startsAt)}`;
    if (students.length !== 1) {
      noteAudit({ subject: `${students.length}`, context, changes: [{ field: 'attendanceMany', before: null, after: status }], reason });
      return;
    }
    noteAudit({
      account: students[0],
      context,
      changes: [{ field: 'attendance', before: previous.get(students[0]) ?? null, after: status }],
      reason,
    });
  }
}
