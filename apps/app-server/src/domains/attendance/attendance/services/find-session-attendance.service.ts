import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { SaveClassSessionService } from 'src/domains/courses/schedule/services';
import { ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { AttendanceCounts, AttendanceState, attendanceState, countAttendance } from '../utils/attendance.util';
import { FindSessionRosterService } from './find-session-roster.service';
import { SESSION_REFS } from '../utils/session-refs.util';
import { AttendanceSource, AttendanceStatus, ClassSessionStatus } from '@academyos/enums';

export interface SessionAttendanceRow {
  student: string;
  name: string;
  phone: string | null;
  studentCode: string | null;
  status: AttendanceStatus | null;
  state: AttendanceState;
  lateMinutes: number;
  checkedInAt: Date | null;
  source: AttendanceSource | null;
  edited: boolean;
  expected: boolean;
}

export interface SessionAttendance {
  session: ClassSessionDocument;
  rows: SessionAttendanceRow[];
  counts: AttendanceCounts;
  opened: boolean;
  closed: boolean;
}

@Injectable()
export class FindSessionAttendanceService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly saveClassSessionService: SaveClassSessionService,
    private readonly findSessionRosterService: FindSessionRosterService,
  ) {}

  async execute(platformId: string, sessionId: string, now = Date.now()): Promise<SessionAttendance> {
    const session = await this.saveClassSessionService.find(platformId, sessionId);
    await session.populate(SESSION_REFS);
    const [expected, records] = await Promise.all([
      this.findSessionRosterService.execute(session),
      this.model.find({ platform: new Types.ObjectId(platformId), session: session._id }).lean(),
    ]);
    const byAccount = new Map(records.map((row) => [String(row.platformAccount), row]));
    const expectedSet = new Set(expected);
    const ids = [...new Set([...expected, ...byAccount.keys()])];

    const accounts = await this.accountModel
      .find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) }, platform: new Types.ObjectId(platformId) })
      .select('displayName phone studentCode account')
      .populate('account', 'fullname')
      .lean();
    const info = new Map(accounts.map((row) => [String(row._id), row]));

    const cancelled = session.status === ClassSessionStatus.CANCELLED;
    const closed = Boolean(session.attendanceClosedAt);
    const rows = ids
      .map((id): SessionAttendanceRow => {
        const record = byAccount.get(id);
        const account = info.get(id) as (PlatformAccount & { account?: { fullname?: string } }) | undefined;
        return {
          student: id,
          name: account?.displayName || account?.account?.fullname || '—',
          phone: account?.phone ?? null,
          studentCode: account?.studentCode ?? null,
          status: record?.status ?? null,
          state: attendanceState({ status: record?.status ?? null, startsAt: session.startsAt, durationMin: session.durationMin, now, cancelled, closed }),
          lateMinutes: record?.lateMinutes ?? 0,
          checkedInAt: record?.checkedInAt ?? null,
          source: record?.source ?? null,
          edited: Boolean(record?.edits?.length),
          expected: expectedSet.has(id),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));

    return {
      session,
      rows,
      counts: countAttendance(rows.map((row) => row.status)),
      opened: Boolean(session.attendanceOpenedAt),
      closed,
    };
  }
}
