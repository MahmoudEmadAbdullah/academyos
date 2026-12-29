import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityModerationLog, CommunityModerationLogDocument } from 'src/domains/community/community/schemas';

@Injectable()
export class FindCommunityLogService {
  constructor(@InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>) {}

  async execute(input: { target?: string | null; member?: string | null }) {
    const filter: Record<string, unknown> = {};
    if (input.target && isValidObjectId(input.target)) filter.target = new Types.ObjectId(input.target);
    if (input.member && isValidObjectId(input.member)) filter.member = new Types.ObjectId(input.member);
    if (!Object.keys(filter).length) return [];
    const rows = await this.logModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate<{ admin: { _id: Types.ObjectId; fullname?: string } | null }>({ path: 'admin', select: 'fullname' })
      .lean();
    return rows.map((row) => ({
      _id: String(row._id),
      targetType: row.targetType,
      target: String(row.target),
      action: row.action,
      by: row.by,
      admin: row.admin ? { _id: String(row.admin._id), name: row.admin.fullname ?? '' } : null,
      reasonCode: row.reasonCode ?? null,
      note: row.note ?? null,
      createdAt: row.createdAt!,
    }));
  }
}
