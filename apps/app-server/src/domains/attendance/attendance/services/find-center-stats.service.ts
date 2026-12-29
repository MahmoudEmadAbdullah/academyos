import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { AttendanceStatus, ClassSessionStatus } from '@academyos/enums';

const WEAK_GROUP_MIN_MARKED = 10;
const WEAK_GROUPS = 3;

export interface CenterPeriodStats {
  attendance: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    rate: number | null;
    days: { day: string; rate: number | null; marked: number }[];
    weakGroups: { group: string; name: string; rate: number; absent: number; marked: number }[];
    missing: number;
  };
  sessions: {
    held: number;
    cancelled: number;
    minutes: number;
    online: number;
  };
}

const rateOf = (present: number, absent: number): number | null => (present + absent ? present / (present + absent) : null);

@Injectable()
export class FindCenterStatsService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
  ) {}

  async execute(platformId: string, from: Date, to: Date, days: string[], now = new Date()): Promise<CenterPeriodStats> {
    const platform = new Types.ObjectId(platformId);
    const until = to.getTime() < now.getTime() ? to : now;
    const sessions = await this.sessionModel
      .find({ platform, deleted: false, startsAt: { $gte: from, $lt: until }, ...courseFilter(currentStaffScope()) })
      .select('startsAt durationMin status url group course attendanceOpenedAt')
      .populate('group', 'name')
      .lean();

    const at = now.getTime();
    const ended = (session: (typeof sessions)[number]) => session.startsAt.getTime() + session.durationMin * 60_000 <= at;
    const live = sessions.filter((session) => session.status !== ClassSessionStatus.CANCELLED);
    const held = live.filter(ended);

    const grouped = live.length
      ? await this.model.aggregate<{ _id: { session: Types.ObjectId; status: AttendanceStatus }; count: number }>([
          { $match: { platform, session: { $in: live.map((session) => session._id) } } },
          { $group: { _id: { session: '$session', status: '$status' }, count: { $sum: 1 } } },
        ])
      : [];
    const bySession = new Map<string, Partial<Record<AttendanceStatus, number>>>();
    for (const row of grouped) {
      const key = String(row._id.session);
      bySession.set(key, { ...(bySession.get(key) ?? {}), [row._id.status]: row.count });
    }

    const totals = { present: 0, late: 0, absent: 0, excused: 0 };
    const perDay = new Map<string, { present: number; absent: number }>();
    const perGroup = new Map<string, { name: string; present: number; absent: number }>();
    for (const session of live) {
      const counts = bySession.get(String(session._id));
      if (!counts) continue;
      const present = (counts[AttendanceStatus.PRESENT] ?? 0) + (counts[AttendanceStatus.LATE] ?? 0);
      const absent = counts[AttendanceStatus.ABSENT] ?? 0;
      totals.present += counts[AttendanceStatus.PRESENT] ?? 0;
      totals.late += counts[AttendanceStatus.LATE] ?? 0;
      totals.absent += absent;
      totals.excused += counts[AttendanceStatus.EXCUSED] ?? 0;
      const day = cairoDay(session.startsAt);
      const daily = perDay.get(day) ?? { present: 0, absent: 0 };
      perDay.set(day, { present: daily.present + present, absent: daily.absent + absent });
      const group = session.group as unknown as { _id: Types.ObjectId; name?: string } | null;
      if (group?._id) {
        const key = String(group._id);
        const row = perGroup.get(key) ?? { name: group.name ?? '—', present: 0, absent: 0 };
        perGroup.set(key, { ...row, present: row.present + present, absent: row.absent + absent });
      }
    }

    return {
      attendance: {
        ...totals,
        rate: rateOf(totals.present + totals.late, totals.absent),
        days: days.map((day) => {
          const row = perDay.get(day);
          return { day, rate: row ? rateOf(row.present, row.absent) : null, marked: row ? row.present + row.absent : 0 };
        }),
        weakGroups: [...perGroup]
          .map(([group, row]) => ({ group, name: row.name, rate: rateOf(row.present, row.absent) ?? 1, absent: row.absent, marked: row.present + row.absent }))
          .filter((row) => row.marked >= WEAK_GROUP_MIN_MARKED && row.absent > 0)
          .sort((a, b) => a.rate - b.rate || b.absent - a.absent)
          .slice(0, WEAK_GROUPS),
        missing: held.filter((session) => (session.course || session.group) && !session.attendanceOpenedAt).length,
      },
      sessions: {
        held: held.length,
        cancelled: sessions.length - live.length,
        minutes: held.reduce((sum, session) => sum + session.durationMin, 0),
        online: held.filter((session) => Boolean(session.url)).length,
      },
    };
  }
}
