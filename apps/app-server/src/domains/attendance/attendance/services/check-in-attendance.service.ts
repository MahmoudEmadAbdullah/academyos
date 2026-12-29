import { isCenterFeatureOn } from 'src/shared/utils/center-features.util';
import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { FindClassSessionsService } from 'src/domains/courses/schedule/services';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { sessionVisible } from 'src/domains/courses/schedule/utils/session-audience.util';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { checkInVerdict, verifyAttendanceCode } from '../utils/attendance.util';
import { attendanceSecret } from '../utils/attendance-secret.util';
import { ATTENDANCE_OPEN_BEFORE_MIN } from '@academyos/constants';
import {
  AttendanceRejection,
  AttendanceSource,
  AttendanceStatus,
  CenterFeature,
  ClassSessionMode,
  ClassSessionStatus,
} from '@academyos/enums';

export interface CheckInResult {
  session: ClassSessionDocument | null;
  status: AttendanceStatus | null;
  lateMinutes: number;
  checkedInAt: Date | null;
  already: boolean;
  rejection: AttendanceRejection | null;
}

const refId = (value: unknown): string | null =>
  value ? String((value as { _id?: Types.ObjectId })._id ?? value) : null;

@Injectable()
export class CheckInAttendanceService {
  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    private readonly findClassSessionsService: FindClassSessionsService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async mine(platformId: string, accountId: string, sessionIds: string[]): Promise<Map<string, AttendanceStatus>> {
    if (!sessionIds.length) return new Map();
    const rows = await this.model
      .find({
        platform: new Types.ObjectId(platformId),
        platformAccount: new Types.ObjectId(accountId),
        session: { $in: sessionIds.map((id) => new Types.ObjectId(id)) },
      })
      .select('session status')
      .lean();
    return new Map(rows.map((row) => [String(row.session), row.status]));
  }

  preview(platformId: string, accountId: string, code: string, now = Date.now()): Promise<CheckInResult> {
    return this.run(platformId, accountId, { code }, now, false);
  }

  byCode(platformId: string, accountId: string, code: string, now = Date.now()): Promise<CheckInResult> {
    return this.run(platformId, accountId, { code }, now, true);
  }

  online(platformId: string, accountId: string, sessionId: string, now = Date.now()): Promise<CheckInResult> {
    return this.run(platformId, accountId, { sessionId }, now, true);
  }

  async byCard(platformId: string, accountId: string, now = Date.now()): Promise<CheckInResult | null> {
    if (!(await isCenterFeatureOn(this.connection, platformId, CenterFeature.ATTENDANCE))) {
      return { session: null, status: null, lateMinutes: 0, checkedInAt: null, already: false, rejection: AttendanceRejection.DISABLED };
    }
    const platform = new Types.ObjectId(platformId);
    const sessions = await this.sessionModel
      .find({
        platform,
        deleted: false,
        mode: ClassSessionMode.IN_PERSON,
        status: { $ne: ClassSessionStatus.CANCELLED },
        startsAt: { $gte: new Date(now - 12 * 3_600_000), $lte: new Date(now + ATTENDANCE_OPEN_BEFORE_MIN * 60_000) },
      })
      .select('course group startsAt durationMin status')
      .lean();
    if (!sessions.length) return null;

    const viewer = await this.findClassSessionsService.viewer(platformId, accountId);
    const open = sessions.filter(
      (session) =>
        sessionVisible({ course: refId(session.course), group: refId(session.group) }, viewer) &&
        checkInVerdict({ startsAt: session.startsAt, durationMin: session.durationMin, now, cancelled: false }).ok,
    );
    if (!open.length) return null;

    const recorded = new Set(
      (await this.model.find({ session: { $in: open.map((row) => row._id) }, platformAccount: new Types.ObjectId(accountId) }).select('session').lean()).map(
        (row) => String(row.session),
      ),
    );
    const distance = (row: { startsAt: Date }) => Math.abs(new Date(row.startsAt).getTime() - now);
    const pending = open.filter((row) => !recorded.has(String(row._id))).sort((x, y) => distance(x) - distance(y));
    const chosen = pending[0] ?? [...open].sort((x, y) => new Date(y.startsAt).getTime() - new Date(x.startsAt).getTime())[0];
    return this.run(platformId, accountId, { sessionId: String(chosen._id), card: true }, now, true);
  }

  private async run(
    platformId: string,
    accountId: string,
    by: { code?: string; sessionId?: string; card?: boolean },
    now: number,
    write: boolean,
  ): Promise<CheckInResult> {
    const result = (rejection: AttendanceRejection, session: ClassSessionDocument | null = null): CheckInResult => ({
      session,
      status: null,
      lateMinutes: 0,
      checkedInAt: null,
      already: false,
      rejection,
    });

    let sessionId = by.sessionId ?? null;
    if (by.code !== undefined) {
      const verified = verifyAttendanceCode(attendanceSecret(), by.code, now);
      if ('error' in verified) return result(verified.error);
      sessionId = verified.sessionId;
    }
    if (!sessionId || !Types.ObjectId.isValid(sessionId)) return result(AttendanceRejection.INVALID);
    if (!(await isCenterFeatureOn(this.connection, platformId, CenterFeature.ATTENDANCE))) return result(AttendanceRejection.DISABLED);

    const platform = new Types.ObjectId(platformId);
    const session = await this.sessionModel
      .findOne({ _id: new Types.ObjectId(sessionId), platform, deleted: false })
      .populate('course', 'title')
      .exec();
    if (!session) return result(AttendanceRejection.INVALID);
    if (by.sessionId && !by.card && session.mode !== ClassSessionMode.ONLINE) return result(AttendanceRejection.NOT_ONLINE, session);

    const viewer = await this.findClassSessionsService.viewer(platformId, accountId);
    if (!sessionVisible({ course: refId(session.course), group: refId(session.group) }, viewer)) {
      return result(AttendanceRejection.NOT_YOURS, session);
    }

    const existing = await this.model.findOne({ session: session._id, platformAccount: new Types.ObjectId(accountId) }).lean();
    if (existing) {
      return { session, status: existing.status, lateMinutes: existing.lateMinutes, checkedInAt: existing.checkedInAt, already: true, rejection: null };
    }

    const verdict = checkInVerdict({
      startsAt: session.startsAt,
      durationMin: session.durationMin,
      now,
      cancelled: session.status === ClassSessionStatus.CANCELLED,
    });
    if (!verdict.ok) return result(verdict.reason, session);
    if (!write) return { session, status: verdict.status, lateMinutes: verdict.lateMinutes, checkedInAt: null, already: false, rejection: null };

    const at = new Date(now);
    try {
      await this.model.create({
        platform,
        session: session._id,
        platformAccount: new Types.ObjectId(accountId),
        status: verdict.status,
        lateMinutes: verdict.lateMinutes,
        checkedInAt: at,
        source: by.card ? AttendanceSource.CARD : by.code !== undefined ? AttendanceSource.QR : AttendanceSource.ONLINE,
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const first = await this.model.findOne({ session: session._id, platformAccount: new Types.ObjectId(accountId) }).lean();
      if (first) return { session, status: first.status, lateMinutes: first.lateMinutes, checkedInAt: first.checkedInAt, already: true, rejection: null };
    }
    if (!session.attendanceOpenedAt) {
      await this.sessionModel.updateOne({ _id: session._id, attendanceOpenedAt: null }, { $set: { attendanceOpenedAt: at } });
    }
    return { session, status: verdict.status, lateMinutes: verdict.lateMinutes, checkedInAt: at, already: false, rejection: null };
  }
}
