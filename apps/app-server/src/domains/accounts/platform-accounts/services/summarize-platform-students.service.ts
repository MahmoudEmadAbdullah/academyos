import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';
import { PlatformAccountSource, PlatformAccountStatus } from '@academyos/enums';

export interface StudentsSummary {
  total: number;
  active: number;
  suspended: number;
  recent: number;
}

const RECENT_DAYS = 30;

@Injectable()
export class SummarizePlatformStudentsService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
  ) {}

  async joinedBetween(platform: string, from: Date, to: Date): Promise<{ total: number; staff: number; self: number }> {
    const rows = await this.model.aggregate<{ _id: string | null; count: number }>([
      { $match: { platform: new Types.ObjectId(platform), deleted: false, joinedAt: { $gte: from, $lt: to } } },
      { $group: { _id: '$source', count: { $sum: 1 } } },
    ]);
    const of = (source: PlatformAccountSource) => rows.find((row) => row._id === source)?.count ?? 0;
    return { total: rows.reduce((sum, row) => sum + row.count, 0), staff: of(PlatformAccountSource.STAFF), self: of(PlatformAccountSource.SELF) };
  }

  async execute(platform: string, only?: string[] | null): Promise<StudentsSummary> {
    const base = {
      platform: new Types.ObjectId(platform),
      deleted: false,
      ...(only ? { _id: { $in: only.map((id) => new Types.ObjectId(id)) } } : {}),
    };

    const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);

    const [total, active, recent] = await Promise.all([
      this.model.countDocuments(base),
      this.model.countDocuments({ ...base, status: PlatformAccountStatus.ACTIVE }),
      this.model.countDocuments({ ...base, joinedAt: { $gte: since } }),
    ]);

    return { total, active, suspended: total - active, recent };
  }
}
