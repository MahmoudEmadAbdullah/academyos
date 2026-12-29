import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { FindEntitledAccountsService } from './find-entitled-accounts.service';
import { STUDENT_NOTE_MAX } from '@academyos/constants';
import { AttendanceStatus, GuardianRelation, PlatformAccountStatus } from '@academyos/enums';

const MAX_STUDENTS = 3000;
const ATTENDANCE_WINDOW_MS = 30 * 86_400_000;

export interface StudentRosterFilter {
  group?: string | null;
  course?: string | null;
  instructor?: string | null;
  status?: PlatformAccountStatus | null;
  only?: string[] | null;
  attendance: boolean;
  fees: boolean;
}

export interface StudentRosterRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  code: string | null;
  status: PlatformAccountStatus;
  joinedAt: Date | null;
  note: string | null;
  guardian: { name: string | null; relation: GuardianRelation | null; phone: string | null; email: string | null; consent: boolean; optedOut: boolean } | null;
  groups: { id: string; name: string }[];
  courses: { id: string; name: string }[];
  allCourses: boolean;
  attendance: { present: number; late: number; absent: number; excused: number; rate: number | null } | null;
  dueMinor: number | null;
}

export interface StudentRoster {
  rows: StudentRosterRow[];
  truncated: boolean;
  courses: { id: string; title: string; instructors: { id: string; name: string }[] }[];
  groups: { id: string; name: string }[];
  instructors: { id: string; name: string }[];
}

@Injectable()
export class FindStudentRosterService {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
  ) {}

  async execute(platformId: string, filter: StudentRosterFilter): Promise<StudentRoster> {
    const platform = new Types.ObjectId(platformId);
    const oid = (value: string) => (Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null);

    const [courseDocs, groupDocs, instructorDocs, entitled] = await Promise.all([
      this.connection.collection('courses').find({ platform, deleted: false }, { projection: { title: 1, instructors: 1 } }).sort({ title: 1 }).toArray(),
      this.connection.collection('studentgroups').find({ platform, deleted: false }, { projection: { name: 1 } }).sort({ name: 1 }).toArray(),
      this.connection.collection('instructors').find({ platform, deleted: false }, { projection: { name: 1 } }).sort({ name: 1 }).toArray(),
      this.findEntitledAccountsService.execute(platformId),
    ]);
    const instructorName = new Map(instructorDocs.map((row) => [String(row._id), String(row.name)]));
    const courses = courseDocs.map((row) => ({
      id: String(row._id),
      title: String(row.title),
      instructors: ((row.instructors as Types.ObjectId[] | undefined) ?? [])
        .map((id) => ({ id: String(id), name: instructorName.get(String(id)) ?? '' }))
        .filter((row) => row.name),
    }));
    const groups = groupDocs.map((row) => ({ id: String(row._id), name: String(row.name) }));
    const groupName = new Map(groups.map((row) => [row.id, row.name]));

    if (filter.group && !groupName.has(filter.group)) throw new NotFoundException('المجموعة غير موجودة');
    let scopeCourses: string[] | null = null;
    if (filter.course) {
      if (!courses.some((row) => row.id === filter.course)) throw new NotFoundException('الكورس غير موجود');
      scopeCourses = [filter.course];
    } else if (filter.instructor) {
      if (!instructorName.has(filter.instructor)) throw new NotFoundException('المدرّس غير موجود');
      scopeCourses = courses.filter((row) => row.instructors.some((one) => one.id === filter.instructor)).map((row) => row.id);
    }
    const inCourses = (id: string) => {
      if (!scopeCourses) return true;
      if (entitled.all.has(id)) return true;
      return scopeCourses.some((course) => entitled.byCourse.get(course)?.has(id));
    };

    const where: Record<string, unknown> = { platform, deleted: false };
    if (filter.status) {
      if (!Object.values(PlatformAccountStatus).includes(filter.status)) throw new BadRequestException('اختيار غير صالح');
      where.status = filter.status;
    }
    if (filter.group) where.groups = oid(filter.group);
    if (filter.only) where._id = { $in: filter.only.map(oid).filter(Boolean) };
    const found = await this.accountModel
      .find(where)
      .select('account displayName phone groups notes guardian studentCode status joinedAt createdAt')
      .lean()
      .exec();
    const accounts = found.filter((row) => inCourses(String(row._id)));
    const truncated = accounts.length > MAX_STUDENTS;
    const picked = accounts.slice(0, MAX_STUDENTS);
    if (!picked.length) return { rows: [], truncated: false, courses, groups, instructors: instructorDocs.map((row) => ({ id: String(row._id), name: String(row.name) })) };
    const ids = picked.map((row) => row._id as Types.ObjectId);

    const [people, attendance, dues] = await Promise.all([
      this.connection
        .collection('accounts')
        .find({ _id: { $in: picked.map((row) => row.account) } }, { projection: { fullname: 1, email: 1 } })
        .toArray(),
      filter.attendance ? this.attendance(platform, ids) : Promise.resolve(null),
      filter.fees ? this.dues(platform, ids) : Promise.resolve(null),
    ]);
    const person = new Map(people.map((row) => [String(row._id), row]));

    const rows: StudentRosterRow[] = picked.map((row) => {
      const id = String(row._id);
      const owner = person.get(String(row.account));
      const all = entitled.all.has(id);
      const guardian = row.guardian;
      return {
        id,
        name: row.displayName || String(owner?.fullname ?? '') || '—',
        email: (owner?.email as string | null | undefined) ?? null,
        phone: row.phone ?? null,
        code: row.studentCode ?? null,
        status: row.status ?? PlatformAccountStatus.ACTIVE,
        joinedAt: row.joinedAt ?? row.createdAt ?? null,
        note: row.notes ?? null,
        guardian: guardian
          ? {
              name: guardian.name ?? null,
              relation: guardian.relation ?? null,
              phone: guardian.phone ?? null,
              email: guardian.email ?? null,
              consent: Boolean(guardian.consentAt) && !guardian.optOutAt,
              optedOut: Boolean(guardian.optOutAt),
            }
          : null,
        groups: (row.groups ?? []).map(String).filter((group) => groupName.has(group)).map((group) => ({ id: group, name: groupName.get(group)! })),
        courses: all ? [] : courses.filter((course) => entitled.byCourse.get(course.id)?.has(id)).map((course) => ({ id: course.id, name: course.title })),
        allCourses: all,
        attendance: attendance ? (attendance.get(id) ?? { present: 0, late: 0, absent: 0, excused: 0, rate: null }) : null,
        dueMinor: dues ? (dues.get(id) ?? 0) : null,
      };
    });
    return { rows, truncated, courses, groups, instructors: instructorDocs.map((row) => ({ id: String(row._id), name: String(row.name) })) };
  }

  private async attendance(platform: Types.ObjectId, ids: Types.ObjectId[]) {
    const since = new Date(Date.now() - ATTENDANCE_WINDOW_MS);
    const sessions = await this.connection
      .collection('classsessions')
      .find({ platform, deleted: { $ne: true }, startsAt: { $gte: since, $lte: new Date() } }, { projection: { _id: 1 } })
      .toArray();
    const result = new Map<string, { present: number; late: number; absent: number; excused: number; rate: number | null }>();
    if (!sessions.length) return result;
    const counts = await this.connection
      .collection('attendancerecords')
      .aggregate<{ _id: { student: Types.ObjectId; status: AttendanceStatus }; count: number }>([
        { $match: { platform, session: { $in: sessions.map((row) => row._id) }, platformAccount: { $in: ids } } },
        { $group: { _id: { student: '$platformAccount', status: '$status' }, count: { $sum: 1 } } },
      ])
      .toArray();
    for (const row of counts) {
      const key = String(row._id.student);
      const entry = result.get(key) ?? { present: 0, late: 0, absent: 0, excused: 0, rate: null };
      if (row._id.status in entry) entry[row._id.status as 'present'] += row.count;
      result.set(key, entry);
    }
    for (const entry of result.values()) {
      const counted = entry.present + entry.late + entry.absent;
      entry.rate = counted ? (entry.present + entry.late) / counted : null;
    }
    return result;
  }

  private async dues(platform: Types.ObjectId, ids: Types.ObjectId[]) {
    const rows = await this.connection
      .collection('tuition_charges')
      .aggregate<{ _id: Types.ObjectId; due: number }>([
        { $match: { platform, student: { $in: ids }, needsDecision: { $ne: true } } },
        { $project: { student: 1, rest: { $subtract: ['$amountMinor', { $add: [{ $ifNull: ['$discountMinor', 0] }, { $ifNull: ['$paidMinor', 0] }] }] } } },
        { $match: { rest: { $gt: 0 } } },
        { $group: { _id: '$student', due: { $sum: '$rest' } } },
      ])
      .toArray();
    return new Map(rows.map((row) => [String(row._id), row.due]));
  }

  async saveNote(platformId: string, accountId: string, note: string | null): Promise<string | null> {
    const value = (note ?? '').replace(/\s+\n/g, '\n').trim().slice(0, STUDENT_NOTE_MAX) || null;
    const saved = Types.ObjectId.isValid(accountId)
      ? await this.accountModel.findOneAndUpdate(
          { _id: new Types.ObjectId(accountId), platform: new Types.ObjectId(platformId), deleted: false },
          { $set: { notes: value } },
          { new: true, projection: { notes: 1 } },
        )
      : null;
    if (!saved) throw new NotFoundException('الطالب غير موجود');
    return saved.notes ?? null;
  }
}
