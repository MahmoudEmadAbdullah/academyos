import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { FindScopedStudentsService } from 'src/domains/courses/access/services/find-scoped-students.service';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { endOfCairoDay, isDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { AttendanceState, AttendanceSummary, attendanceState, summarizeAttendance } from '../utils/attendance.util';
import { FindSessionRosterService } from './find-session-roster.service';
import { SESSION_REFS } from '../utils/session-refs.util';
import { AttendanceStatus, ClassSessionStatus } from '@academyos/enums';

const MAX_DAYS = 190;
const MAX_SESSIONS = 1200;
const MAX_STUDENTS = 3000;

export interface AttendanceSheetFilter {
  from: string;
  to: string;
  course?: string | null;
  group?: string | null;
  student?: string | null;
}

export interface AttendanceSheetCell {
  session: string;
  state: AttendanceState;
  lateMinutes: number;
}

export interface AttendanceSheetStudent {
  id: string;
  name: string;
  code: string | null;
  groups: string[];
  guardianName: string | null;
  summary: AttendanceSummary;
  cells: AttendanceSheetCell[];
}

export interface AttendanceSheet {
  sessions: ClassSessionDocument[];
  students: AttendanceSheetStudent[];
  truncated: boolean;
}

@Injectable()
export class FindAttendanceSheetService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findSessionRosterService: FindSessionRosterService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
  ) {}

  async execute(platformId: string, filter: AttendanceSheetFilter, now = Date.now()): Promise<AttendanceSheet> {
    if (!isDay(filter.from) || !isDay(filter.to) || filter.to < filter.from) throw new BadRequestException('يُرجى تحديد بداية الفترة ونهايتها');
    if ((Date.parse(`${filter.to}T00:00:00Z`) - Date.parse(`${filter.from}T00:00:00Z`)) / 86_400_000 >= MAX_DAYS) {
      throw new BadRequestException('أقصى فترة للكشف ستّة أشهر');
    }
    const platform = new Types.ObjectId(platformId);
    const oid = (value: string) => (Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null);
    if (filter.student) await this.findScopedStudentsService.assert(platformId, filter.student);

    const end = Math.min(endOfCairoDay(filter.to).getTime(), now);
    const and: Record<string, unknown>[] = [courseFilter(currentStaffScope())];
    if (filter.course) and.push({ course: oid(filter.course) });
    if (filter.group) and.push({ group: oid(filter.group) });
    const found = await this.sessionModel
      .find({
        platform,
        deleted: false,
        status: { $ne: ClassSessionStatus.CANCELLED },
        startsAt: { $gte: startOfCairoDay(filter.from), $lt: new Date(end) },
        $and: and,
      })
      .sort({ startsAt: 1 })
      .limit(MAX_SESSIONS + 1)
      .populate(SESSION_REFS)
      .exec();
    const truncatedSessions = found.length > MAX_SESSIONS;
    const sessions = found.slice(0, MAX_SESSIONS);
    if (!sessions.length) return { sessions: [], students: [], truncated: false };

    const [rosters, records] = await Promise.all([
      this.findSessionRosterService.forSessions(sessions),
      this.model
        .find({ platform, session: { $in: sessions.map((row) => row._id) }, ...(filter.student ? { platformAccount: oid(filter.student) } : {}) })
        .select('session platformAccount status lateMinutes')
        .lean(),
    ]);
    const recordOf = new Map(records.map((row) => [`${row.session}:${row.platformAccount}`, row]));

    const members = new Map<string, Set<string>>();
    for (const session of sessions) {
      const ids = new Set(rosters.get(String(session._id)) ?? []);
      for (const row of records) if (String(row.session) === String(session._id)) ids.add(String(row.platformAccount));
      members.set(String(session._id), ids);
    }
    let studentIds = [...new Set([...members.values()].flatMap((ids) => [...ids]))];
    if (filter.student) studentIds = studentIds.filter((id) => id === filter.student);
    const scoped = await this.findScopedStudentsService.ids(platformId);
    if (scoped) {
      const allowed = new Set(scoped);
      studentIds = studentIds.filter((id) => allowed.has(id));
    }
    const truncatedStudents = studentIds.length > MAX_STUDENTS;

    const accounts = await this.accountModel
      .find({ platform, _id: { $in: studentIds.slice(0, MAX_STUDENTS).map((id) => new Types.ObjectId(id)) } })
      .select('displayName studentCode groups guardian account')
      .populate('account', 'fullname')
      .lean();

    const students = accounts.map((account) => {
      const id = String(account._id);
      const cells: AttendanceSheetCell[] = [];
      for (const session of sessions) {
        if (!members.get(String(session._id))?.has(id)) continue;
        const record = recordOf.get(`${session._id}:${id}`);
        cells.push({
          session: String(session._id),
          state: attendanceState({
            status: (record?.status as AttendanceStatus | undefined) ?? null,
            startsAt: session.startsAt,
            durationMin: session.durationMin,
            now,
            cancelled: false,
            closed: Boolean(session.attendanceClosedAt),
          }),
          lateMinutes: record?.lateMinutes ?? 0,
        });
      }
      const info = account as unknown as {
        displayName?: string | null;
        studentCode?: string | null;
        groups?: Types.ObjectId[];
        guardian?: { name?: string | null } | null;
        account?: { fullname?: string } | null;
      };
      return {
        id,
        name: info.displayName || info.account?.fullname || '—',
        code: info.studentCode ?? null,
        groups: (info.groups ?? []).map(String),
        guardianName: info.guardian?.name ?? null,
        summary: summarizeAttendance(cells.map((cell) => cell.state)),
        cells,
      };
    });
    students.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    return { sessions, students, truncated: truncatedSessions || truncatedStudents };
  }
}
