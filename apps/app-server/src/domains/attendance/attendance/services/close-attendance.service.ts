import { platformsWithout } from 'src/shared/utils/center-features.util';
import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { ATTENDANCE_CLOSE_LOOKBACK_MS } from 'src/shared/constants';
import { AttendanceRecord, AttendanceRecordDocument } from '../schemas/attendance-record.schema';
import { FindSessionRosterService } from './find-session-roster.service';
import {
  AttendanceSource,
  AttendanceStatus,
  CenterFeature,
  ClassSessionStatus,
} from '@academyos/enums';

const MAX_SESSION_MS = 10 * 3_600_000;
const BATCH = 50;

@Injectable()
export class CloseAttendanceService {
  private readonly logger = new Logger(CloseAttendanceService.name);

  constructor(
    @InjectModel(AttendanceRecord.name) private readonly model: Model<AttendanceRecordDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    private readonly findSessionRosterService: FindSessionRosterService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(now = Date.now()): Promise<number> {
    const candidates = await this.sessionModel
      .find({
        attendanceOpenedAt: { $ne: null },
        attendanceClosedAt: null,
        deleted: false,
        startsAt: { $lte: new Date(now) },
        $or: [
          { startsAt: { $gte: new Date(now - ATTENDANCE_CLOSE_LOOKBACK_MS - MAX_SESSION_MS) } },
          { attendanceOpenedAt: { $gte: new Date(now - ATTENDANCE_CLOSE_LOOKBACK_MS) } },
        ],
      })
      .limit(BATCH)
      .exec();

    const off = candidates.length ? await platformsWithout(this.connection, CenterFeature.ATTENDANCE) : new Set<string>();
    let closed = 0;
    for (const session of candidates) {
      if (session.startsAt.getTime() + session.durationMin * 60_000 > now) continue;
      try {
        if (session.status !== ClassSessionStatus.CANCELLED && !off.has(String(session.platform))) await this.markAbsent(session);
        const done = await this.sessionModel.updateOne(
          { _id: session._id, attendanceClosedAt: null },
          { $set: { attendanceClosedAt: new Date(now) } },
        );
        if (done.modifiedCount) closed += 1;
      } catch (error) {
        this.logger.error(`attendance close failed · ${String(session._id)} · ${(error as Error).message}`);
      }
    }
    return closed;
  }

  private async markAbsent(session: ClassSessionDocument): Promise<void> {
    const roster = await this.findSessionRosterService.execute(session);
    if (!roster.length) return;
    const recorded = new Set(
      (await this.model.find({ session: session._id }).distinct('platformAccount')).map(String),
    );
    const missing = roster.filter((id) => !recorded.has(id));
    if (!missing.length) return;
    await this.model
      .insertMany(
        missing.map((id) => ({
          platform: session.platform,
          session: session._id,
          platformAccount: new Types.ObjectId(id),
          status: AttendanceStatus.ABSENT,
          lateMinutes: 0,
          checkedInAt: null,
          source: AttendanceSource.AUTO,
        })),
        { ordered: false },
      )
      .catch((error: { code?: number; writeErrors?: unknown[] }) => {
        if (error.code !== 11000) throw error;
      });
  }
}
