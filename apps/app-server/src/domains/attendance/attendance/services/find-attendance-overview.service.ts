import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { SESSION_REFS } from '../utils/session-refs.util';
import { AttendanceStatus } from '@academyos/enums';

const MAX_RANGE_MS = 93 * 86_400_000;

export interface AttendanceOverviewRow {
  session: ClassSessionDocument;
  present: number;
  late: number;
  absent: number;
  excused: number;
  closed: boolean;
}

@Injectable()
export class FindAttendanceOverviewService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
  ) {}

  async execute(platformId: string, from: Date, to: Date): Promise<AttendanceOverviewRow[]> {
    if (!(from < to) || to.getTime() - from.getTime() > MAX_RANGE_MS) throw new BadRequestException('الفترة غير صحيحة — ٩٣ يومًا بحدّ أقصى');
    const platform = new Types.ObjectId(platformId);
    const sessions = await this.sessionModel
      .find({ platform, deleted: false, attendanceOpenedAt: { $ne: null }, startsAt: { $gte: from, $lt: to }, ...courseFilter(currentStaffScope()) })
      .sort({ startsAt: -1 })
      .limit(500)
      .populate(SESSION_REFS)
      .exec();
    if (!sessions.length) return [];

    const grouped = await this.model.aggregate<{ _id: { session: Types.ObjectId; status: AttendanceStatus }; count: number }>([
      { $match: { platform, session: { $in: sessions.map((row) => row._id) } } },
      { $group: { _id: { session: '$session', status: '$status' }, count: { $sum: 1 } } },
    ]);
    const counts = new Map<string, Record<string, number>>();
    for (const row of grouped) {
      const key = String(row._id.session);
      counts.set(key, { ...(counts.get(key) ?? {}), [row._id.status]: row.count });
    }
    return sessions.map((session) => {
      const row = counts.get(String(session._id)) ?? {};
      return {
        session,
        present: row[AttendanceStatus.PRESENT] ?? 0,
        late: row[AttendanceStatus.LATE] ?? 0,
        absent: row[AttendanceStatus.ABSENT] ?? 0,
        excused: row[AttendanceStatus.EXCUSED] ?? 0,
        closed: Boolean(session.attendanceClosedAt),
      };
    });
  }
}
