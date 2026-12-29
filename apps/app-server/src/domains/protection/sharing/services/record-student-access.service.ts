import { Injectable, Logger } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACCESS_RECORD_WINDOW_MS } from 'src/shared/constants';
import { SharingAlert, SharingAlertDocument } from '../schemas/sharing-alert.schema';
import { StudentAccess, StudentAccessDocument } from '../schemas/student-access.schema';
import { assessSharing, cairoDay } from '../utils/assess-sharing.util';

export interface StudentAccessInput {
  platform: string;
  platformAccount: string;
  device: string;
  city: string;
  country: string | null;
}

const MAX_THROTTLE_KEYS = 20_000;
const KEEP_MS = 30 * 86_400_000;

@Injectable()
export class RecordStudentAccessService {
  private readonly logger = new Logger(RecordStudentAccessService.name);
  private readonly recent = new Map<string, number>();

  constructor(
    @InjectModel(StudentAccess.name) private readonly accessModel: Model<StudentAccessDocument>,
    @InjectModel(SharingAlert.name) private readonly alertModel: Model<SharingAlertDocument>,
    private readonly notifyService: NotifyService,
  ) {}

  record(input: StudentAccessInput): void {
    if (!input.device) return;
    const now = new Date();
    const day = cairoDay(now);
    const key = `${input.platformAccount}|${day}|${input.device}|${input.city}`;
    const last = this.recent.get(key);
    if (last && now.getTime() - last < ACCESS_RECORD_WINDOW_MS) return;
    if (this.recent.size > MAX_THROTTLE_KEYS) this.recent.clear();
    this.recent.set(key, now.getTime());

    void this.write(input, day, now).catch((error: Error) => this.logger.warn(`student access record failed · ${error.message}`));
  }

  private async write(input: StudentAccessInput, day: string, now: Date): Promise<void> {
    const platform = new Types.ObjectId(input.platform);
    const platformAccount = new Types.ObjectId(input.platformAccount);
    const result = await this.accessModel.updateOne(
      { platformAccount, day, device: input.device, city: input.city },
      {
        $set: { lastAt: now, country: input.country },
        $setOnInsert: { platform, expireAt: new Date(now.getTime() + KEEP_MS) },
      },
      { upsert: true },
    );
    if (!result.upsertedCount) return;

    const rows = await this.accessModel.find({ platformAccount, day }).select('device city').lean();
    const assessment = assessSharing(rows.map((row) => ({ device: row.device, city: row.city ?? '' })));
    if (!assessment.reasons.length) return;

    const alert = await this.alertModel.updateOne(
      { platformAccount, day },
      {
        $set: { reasons: assessment.reasons, cities: assessment.cities, devices: assessment.devices },
        $setOnInsert: { platform },
      },
      { upsert: true },
    );
    if (alert.upsertedCount) this.notifyService.sharingAlert(platform, platformAccount, day);
  }
}
