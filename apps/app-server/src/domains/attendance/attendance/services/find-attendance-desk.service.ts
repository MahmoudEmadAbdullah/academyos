import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { centerFeatureOn } from 'src/shared/utils/center-features.util';
import { endOfCairoDay, isDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { SessionAttendancePhase, sessionAttendancePhase } from '../utils/attendance.util';
import { SESSION_REFS } from '../utils/session-refs.util';
import { AttendanceStatus, CenterFeature, ClassSessionStatus } from '@academyos/enums';

const MISSING_LOOKBACK_MS = 7 * 86_400_000;
const DAY_MAX = 200;
const MISSING_MAX = 50;

export interface AttendanceDeskRow {
  session: ClassSessionDocument;
  phase: SessionAttendancePhase;
  attendance: 'none' | 'open' | 'closed';
  present: number;
  late: number;
  absent: number;
  excused: number;
  hasRoster: boolean;
}

export interface AttendanceDesk {
  day: string;
  enabled: boolean;
  sessions: AttendanceDeskRow[];
  missing: AttendanceDeskRow[];
}

@Injectable()
export class FindAttendanceDeskService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
  ) {}

  async execute(platform: PlatformDocument, day: string, now = Date.now()): Promise<AttendanceDesk> {
    if (!isDay(day)) throw new BadRequestException('يُرجى اختيار يوم صحيح');
    const platformId = platform._id as Types.ObjectId;
    const scope = courseFilter(currentStaffScope());
    const from = startOfCairoDay(day);
    const to = endOfCairoDay(day);

    const [sessions, missing] = await Promise.all([
      this.sessionModel
        .find({ platform: platformId, deleted: false, startsAt: { $gte: from, $lt: to }, ...scope })
        .sort({ startsAt: 1 })
        .limit(DAY_MAX)
        .populate(SESSION_REFS)
        .exec(),
      this.sessionModel
        .find({
          platform: platformId,
          deleted: false,
          status: { $ne: ClassSessionStatus.CANCELLED },
          attendanceOpenedAt: null,
          startsAt: { $gte: new Date(now - MISSING_LOOKBACK_MS), $lt: new Date(now) },
          $or: [{ course: { $ne: null } }, { group: { $ne: null } }],
          ...scope,
        })
        .sort({ startsAt: -1 })
        .limit(MISSING_MAX * 2)
        .populate(SESSION_REFS)
        .exec(),
    ]);
    const pending = missing
      .filter((row) => row.startsAt.getTime() + row.durationMin * 60_000 <= now && !(row.startsAt >= from && row.startsAt < to))
      .slice(0, MISSING_MAX);

    const all = [...sessions, ...pending];
    const grouped = all.length
      ? await this.model.aggregate<{ _id: { session: Types.ObjectId; status: AttendanceStatus }; count: number }>([
          { $match: { platform: platformId, session: { $in: all.map((row) => row._id) } } },
          { $group: { _id: { session: '$session', status: '$status' }, count: { $sum: 1 } } },
        ])
      : [];
    const counts = new Map<string, Record<string, number>>();
    for (const row of grouped) {
      const key = String(row._id.session);
      counts.set(key, { ...(counts.get(key) ?? {}), [row._id.status]: row.count });
    }
    const toRow = (session: ClassSessionDocument): AttendanceDeskRow => {
      const row = counts.get(String(session._id)) ?? {};
      return {
        session,
        phase: sessionAttendancePhase({
          startsAt: session.startsAt,
          durationMin: session.durationMin,
          now,
          cancelled: session.status === ClassSessionStatus.CANCELLED,
        }),
        attendance: session.attendanceClosedAt ? 'closed' : session.attendanceOpenedAt ? 'open' : 'none',
        present: row[AttendanceStatus.PRESENT] ?? 0,
        late: row[AttendanceStatus.LATE] ?? 0,
        absent: row[AttendanceStatus.ABSENT] ?? 0,
        excused: row[AttendanceStatus.EXCUSED] ?? 0,
        hasRoster: Boolean(session.course || session.group),
      };
    };
    return { day, enabled: centerFeatureOn(platform, CenterFeature.ATTENDANCE), sessions: sessions.map(toRow), missing: pending.map(toRow) };
  }
}
