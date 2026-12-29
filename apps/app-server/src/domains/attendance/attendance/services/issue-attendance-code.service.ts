import { centerFeatureOn } from 'src/shared/utils/center-features.util';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as QRCode from 'qrcode';
import { SaveClassSessionService } from 'src/domains/courses/schedule/services';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ATTENDANCE_CODE_WINDOW_SEC, ATTENDANCE_PAGE_PATH } from 'src/shared/constants';
import { attendanceCode, checkInVerdict } from '../utils/attendance.util';
import { attendanceSecret } from '../utils/attendance-secret.util';
import { CenterFeature, ClassSessionStatus } from '@academyos/enums';

export interface IssuedAttendanceCode {
  url: string;
  svg: string;
  expiresAt: Date;
  refreshSec: number;
}

@Injectable()
export class IssueAttendanceCodeService {
  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    private readonly saveClassSessionService: SaveClassSessionService,
  ) {}

  async execute(platform: PlatformDocument, sessionId: string, now = Date.now()): Promise<IssuedAttendanceCode> {
    if (!centerFeatureOn(platform, CenterFeature.ATTENDANCE)) {
      throw new BadRequestException({ code: 'ATTENDANCE_DISABLED', message: 'الحضور الإلكتروني متوقّف في هذه المنصّة' });
    }
    const session = await this.saveClassSessionService.find(String(platform._id), sessionId);
    const verdict = checkInVerdict({
      startsAt: session.startsAt,
      durationMin: session.durationMin,
      now,
      cancelled: session.status === ClassSessionStatus.CANCELLED,
    });
    if (!verdict.ok) {
      throw new BadRequestException({
        code: 'ATTENDANCE_NOT_OPEN',
        message: verdict.reason === 'cancelled' ? 'هذه الحصّة ملغاة' : verdict.reason === 'closed' ? 'انتهت الحصّة وأُغلق تسجيل الحضور' : 'يُتاح تسجيل الحضور قبل بداية الحصّة بربع ساعة',
      });
    }
    if (!session.attendanceOpenedAt) {
      await this.model.updateOne({ _id: session._id, attendanceOpenedAt: null }, { $set: { attendanceOpenedAt: new Date(now) } });
    }

    const { code, expiresAt } = attendanceCode(attendanceSecret(), String(session._id), now);
    const site = platform.toObject<{ url?: string }>({ virtuals: true }).url ?? '';
    const url = `${site}${ATTENDANCE_PAGE_PATH}/${code}`;
    const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
    return { url, svg, expiresAt: new Date(expiresAt), refreshSec: ATTENDANCE_CODE_WINDOW_SEC };
  }
}
