import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CommunityMember, CommunityMemberDocument, CommunityModerationLog, CommunityModerationLogDocument } from 'src/domains/community/community/schemas';
import { User, UserDocument } from 'src/domains/users/users/schemas/user.schema';
import { COMMUNITY_STRIKE_REASONS, COMMUNITY_STRIKES } from 'src/shared/constants';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { PresentCommunityAuthorsService } from './present-community-authors.service';

@Injectable()
export class FindCommunityMembersService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly presentAuthors: PresentCommunityAuthorsService,
  ) {}

  async execute(input: { identifier?: string | null }) {
    let members: Array<{ _id: Types.ObjectId; ban: CommunityMember['ban']; createdAt?: Date }>;
    const identifier = input.identifier?.trim();

    if (identifier) {
      const email = identifier.includes('@') ? normalizeEmail(identifier) : null;
      const digits = identifier.replace(/[^\d]/g, '');
      const user = email
        ? await this.userModel.findOne({ email }).select('_id').lean()
        : digits.length >= 8
          ? await this.userModel.findOne({ phone: { $in: [identifier, `+${digits}`, digits] } }).select('_id').lean()
          : null;
      const member = user ? await this.memberModel.findOne({ user: user._id }).select('ban createdAt').lean() : null;
      members = member ? [member] : [];
    } else {
      members = await this.memberModel.find({ ban: { $ne: null } }).sort({ 'ban.at': -1 }).limit(100).select('ban createdAt').lean();
    }

    const since = new Date(Date.now() - COMMUNITY_STRIKES.windowMs);
    const ids = members.map((row) => row._id);
    const [authors, strikes] = await Promise.all([
      this.presentAuthors.execute(ids),
      this.logModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { member: { $in: ids }, action: { $in: ['reject', 'revision_reject'] }, reasonCode: { $in: [...COMMUNITY_STRIKE_REASONS] }, createdAt: { $gte: since } } },
        { $group: { _id: '$member', count: { $sum: 1 } } },
      ]),
    ]);
    const strikesOf = new Map(strikes.map((row) => [String(row._id), row.count]));

    return members.map((row) => ({
      author: authors.get(String(row._id))!,
      ban: row.ban ? { until: row.ban.until ?? null, permanent: row.ban.permanent, reason: row.ban.reason, auto: !row.ban.by, at: row.ban.at } : null,
      strikes: strikesOf.get(String(row._id)) ?? 0,
      joinedAt: row.createdAt ?? null,
    })).filter((row) => row.author);
  }
}
