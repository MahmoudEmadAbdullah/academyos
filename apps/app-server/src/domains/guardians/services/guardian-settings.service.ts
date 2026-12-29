import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { GUARDIAN_REPORT_TIME, isSupportedLocale, SupportedLocale } from 'src/shared/constants';
import { platformsWithout } from 'src/shared/utils/center-features.util';
import { reportTime } from '../utils/guardian-report.util';
import { PhoneHelperService } from 'src/shared/helpers/services';
import { GuardianSettings, GuardianSettingsDocument } from '../schemas/guardian-settings.schema';
import { guardianContact } from '../utils/guardian-copy.util';
import { CenterFeature } from '@academyos/enums';

export interface GuardianSettingsValue {
  examResults: boolean;
  monthly: boolean;
  contactPhone: string | null;
  dailyReport: boolean;
  dailyReportTime: string;
}

export interface GuardianPlatformInfo {
  name: string;
  locale: SupportedLocale;
  contact: string;
}

type SettingsInput = Partial<Omit<GuardianSettingsValue, 'contactPhone' | 'dailyReportTime'>> & { contactPhone?: string | null; dailyReportTime?: string | null };

@Injectable()
export class GuardianSettingsService {
  constructor(
    @InjectModel(GuardianSettings.name) private readonly model: Model<GuardianSettingsDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly phoneHelperService: PhoneHelperService,
  ) {}

  async get(platformId: string): Promise<GuardianSettingsValue> {
    const row = await this.model.findOne({ platform: new Types.ObjectId(platformId) }).lean();
    return toValue(row);
  }

  async save(platformId: string, input: SettingsInput): Promise<GuardianSettingsValue> {
    const set: Partial<GuardianSettingsValue> = {};
    if (input.examResults !== undefined) set.examResults = input.examResults;
    if (input.monthly !== undefined) set.monthly = input.monthly;
    if (input.contactPhone !== undefined) set.contactPhone = this.phone(input.contactPhone);
    if (input.dailyReport !== undefined) set.dailyReport = input.dailyReport;
    if (input.dailyReportTime !== undefined && input.dailyReportTime !== null) {
      if (reportTime(input.dailyReportTime, GUARDIAN_REPORT_TIME) !== input.dailyReportTime) {
        throw new BadRequestException(`وقت التقرير يجب أن يكون بين ${GUARDIAN_REPORT_TIME.from} و${GUARDIAN_REPORT_TIME.to}`);
      }
      set.dailyReportTime = input.dailyReportTime;
    }
    const row = await this.model
      .findOneAndUpdate({ platform: new Types.ObjectId(platformId) }, { $set: set }, { upsert: true, new: true, setDefaultsOnInsert: true })
      .lean();
    return toValue(row);
  }

  async platformInfo(id: Types.ObjectId): Promise<GuardianPlatformInfo> {
    const [platform, language, settings] = await Promise.all([
      this.connection.model<{ name: string; subdomain: string }>('Platform').findById(id).select('name subdomain'),
      this.connection.model<{ locale: string }>('PlatformLanguage').findOne({ platform: id, isDefault: true, deleted: false }).select('locale').lean(),
      this.model.findOne({ platform: id }).select('contactPhone').lean(),
    ]);
    const site = platform?.toObject<{ name?: string; url?: string }>({ virtuals: true });
    const locale = language?.locale;
    return {
      name: site?.name ?? '',
      locale: locale && isSupportedLocale(locale) ? locale : 'ar',
      contact: guardianContact(settings?.contactPhone, site?.url ?? ''),
    };
  }

  private phone(raw: string | null): string | null {
    if (!raw?.trim()) return null;
    try {
      return this.phoneHelperService.normalize(raw, 'EG').e164;
    } catch {
      throw new BadRequestException('رقم تواصل المنصّة غير صالح');
    }
  }

  async claimDailyReports(today: string, clock: string): Promise<Types.ObjectId[]> {
    const rows = await this.model.find({ dailyReport: true, dailyReportDay: { $ne: today } }).select('platform dailyReportTime').lean();
    const off = rows.length ? await platformsWithout(this.connection, CenterFeature.GUARDIANS) : new Set<string>();
    const claimed: Types.ObjectId[] = [];
    for (const row of rows) {
      if (off.has(String(row.platform))) continue;
      if (clock < reportTime(row.dailyReportTime, GUARDIAN_REPORT_TIME)) continue;
      const won = await this.model.updateOne({ _id: row._id, dailyReportDay: { $ne: today } }, { $set: { dailyReportDay: today } });
      if (won.modifiedCount) claimed.push(row.platform);
    }
    return claimed;
  }

  async platformsWith(field: 'examResults' | 'monthly'): Promise<Types.ObjectId[]> {
    const rows = await this.model.find({ [field]: true }).select('platform').lean();
    return rows.map((row) => row.platform);
  }
}

const toValue = (row: Partial<GuardianSettings> | null): GuardianSettingsValue => ({
  examResults: Boolean(row?.examResults),
  monthly: Boolean(row?.monthly),
  contactPhone: row?.contactPhone ?? null,
  dailyReport: Boolean(row?.dailyReport),
  dailyReportTime: reportTime(row?.dailyReportTime, GUARDIAN_REPORT_TIME),
});
