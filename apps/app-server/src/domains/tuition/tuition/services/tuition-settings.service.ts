import { TUITION_ACCESS } from '@academyos/constants';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { TuitionSettings, TuitionSettingsDocument } from '../schemas/tuition-settings.schema';
import { TuitionSessionAccess } from '@academyos/enums';

export interface TuitionSettingsView {
  linkAccess: boolean;
  graceDays: number;
  sessionAccess: TuitionSessionAccess;
}

const DEFAULTS: TuitionSettingsView = { linkAccess: false, graceDays: TUITION_ACCESS.graceDays, sessionAccess: TuitionSessionAccess.CLEAR };

@Injectable()
export class TuitionSettingsService {
  constructor(@InjectModel(TuitionSettings.name) private readonly model: Model<TuitionSettingsDocument>) {}

  async get(platformId: string): Promise<TuitionSettingsView> {
    const row = await this.model.findOne({ platform: new Types.ObjectId(platformId) }).lean();
    return row ? { linkAccess: Boolean(row.linkAccess), graceDays: row.graceDays ?? DEFAULTS.graceDays, sessionAccess: row.sessionAccess ?? DEFAULTS.sessionAccess } : { ...DEFAULTS };
  }

  async linkedPlatforms(): Promise<string[]> {
    const rows = await this.model.find({ linkAccess: true }).select('platform').lean();
    return rows.map((row) => String(row.platform));
  }

  async save(platformId: string, userId: string, input: Partial<TuitionSettingsView>): Promise<{ before: TuitionSettingsView; after: TuitionSettingsView }> {
    const before = await this.get(platformId);
    const after = { ...before, ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && value !== null)) } as TuitionSettingsView;
    if (!Number.isInteger(after.graceDays) || after.graceDays < 0 || after.graceDays > TUITION_ACCESS.maxGraceDays) {
      throw new BadRequestException(`يجب أن تكون المهلة بين ٠ و${TUITION_ACCESS.maxGraceDays} يومًا`);
    }
    if (!Object.values(TuitionSessionAccess).includes(after.sessionAccess)) throw new BadRequestException('طلب غير صالح');
    await this.model.updateOne(
      { platform: new Types.ObjectId(platformId) },
      { $set: { ...after, updatedBy: new Types.ObjectId(userId) } },
      { upsert: true },
    );
    noteAudit({
      changes: (['linkAccess', 'graceDays', 'sessionAccess'] as const)
        .filter((field) => before[field] !== after[field])
        .map((field) => ({ field, before: String(before[field]), after: String(after[field]) })),
    });
    return { before, after };
  }
}
