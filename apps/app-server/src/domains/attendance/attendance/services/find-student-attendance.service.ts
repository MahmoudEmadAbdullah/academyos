import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { AttendanceCounts, countAttendance } from '../utils/attendance.util';
import { AttendanceSource, AttendanceStatus } from '@academyos/enums';

const RECENT = 30;

export interface StudentAttendanceRow {
  session: string;
  title: string;
  startsAt: Date;
  status: AttendanceStatus;
  lateMinutes: number;
  source: AttendanceSource;
}

export interface StudentAttendanceEdit {
  at: Date;
  session: string;
  title: string;
  by: string;
  from: AttendanceStatus | null;
  to: AttendanceStatus;
  reason: string;
}

@Injectable()
export class FindStudentAttendanceService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
  ) {}

  async execute(platformId: string, accountId: string): Promise<{ counts: AttendanceCounts; recent: StudentAttendanceRow[]; edits: StudentAttendanceEdit[] }> {
    const platform = new Types.ObjectId(platformId);
    const records = await this.model.find({ platform, platformAccount: new Types.ObjectId(accountId) }).sort({ createdAt: -1 }).limit(500).lean();
    const sessions = records.length
      ? await this.sessionModel
          .find({ _id: { $in: records.map((row) => row.session) }, platform, ...courseFilter(currentStaffScope()) })
          .select('title startsAt')
          .lean()
      : [];
    const byId = new Map(sessions.map((row) => [String(row._id), row]));
    const visible = records.filter((row) => byId.has(String(row.session)));

    const rows = visible
      .map((row) => {
        const session = byId.get(String(row.session))!;
        return { session: String(row.session), title: session.title, startsAt: session.startsAt, status: row.status, lateMinutes: row.lateMinutes, source: row.source };
      })
      .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

    const edits = visible
      .flatMap((row) =>
        (row.edits ?? []).map((edit) => ({
          at: edit.at,
          session: String(row.session),
          title: byId.get(String(row.session))!.title,
          by: String(edit.by),
          from: edit.from,
          to: edit.to,
          reason: edit.reason,
        })),
      )
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, RECENT);

    return { counts: countAttendance(visible.map((row) => row.status)), recent: rows.slice(0, RECENT), edits };
  }
}
