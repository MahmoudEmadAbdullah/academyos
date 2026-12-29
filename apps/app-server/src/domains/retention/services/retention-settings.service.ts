import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RetentionSettings, RetentionSettingsDocument } from '../schemas/retention-settings.schema';

export interface RetentionSettingsView {
  checkoutAutoRemind: boolean;
  practiceRemind: boolean;
}

const view = (row: Partial<RetentionSettingsView> | null): RetentionSettingsView => ({
  checkoutAutoRemind: row?.checkoutAutoRemind ?? false,
  practiceRemind: row?.practiceRemind ?? false,
});

@Injectable()
export class RetentionSettingsService {
  constructor(@InjectModel(RetentionSettings.name) private readonly model: Model<RetentionSettingsDocument>) {}

  async execute(platformId: string): Promise<RetentionSettingsView> {
    const row = await this.model.findOne({ platform: new Types.ObjectId(platformId) }).lean();
    return view(row);
  }

  async save(platformId: string, input: Partial<RetentionSettingsView>): Promise<RetentionSettingsView> {
    const row = await this.model.findOneAndUpdate(
      { platform: new Types.ObjectId(platformId) },
      {
        $set: {
          ...(input.checkoutAutoRemind === undefined ? {} : { checkoutAutoRemind: input.checkoutAutoRemind }),
          ...(input.practiceRemind === undefined ? {} : { practiceRemind: input.practiceRemind }),
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return view(row);
  }

  async autoRemindPlatforms(): Promise<string[]> {
    const rows = await this.model.find({ checkoutAutoRemind: true }).select('platform').lean();
    return rows.map((row) => String(row.platform));
  }

  async practiceRemindPlatforms(): Promise<string[]> {
    const rows = await this.model.find({ practiceRemind: true }).select('platform').lean();
    return rows.map((row) => String(row.platform));
  }
}
