import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CommunityMember, CommunityMemberDocument } from 'src/domains/community/community/schemas';
import { User, UserDocument } from 'src/domains/users/users/schemas/user.schema';
import { isBanned } from 'src/domains/community/community/utils/community.util';

export interface AdminCommunityAuthor {
  memberId: string;
  userId: string;
  name: string;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  staff: boolean;
  banned: boolean;
  stats: { posts: number; answers: number; accepted: number };
}

@Injectable()
export class PresentCommunityAuthorsService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(ids: unknown[]): Promise<Map<string, AdminCommunityAuthor>> {
    const unique = [...new Set(ids.filter(Boolean).map(String))];
    const result = new Map<string, AdminCommunityAuthor>();
    if (!unique.length) return result;
    const members = await this.memberModel.find({ _id: { $in: unique.map((id) => new Types.ObjectId(id)) } }).lean();
    const users = await this.userModel.find({ _id: { $in: members.map((row) => row.user) } }).select('fullname email phone internal adminRole').lean();
    const userOf = new Map(users.map((user) => [String(user._id), user]));
    const now = new Date();
    for (const member of members) {
      const user = userOf.get(String(member.user));
      result.set(String(member._id), {
        memberId: String(member._id),
        userId: String(member.user),
        name: user?.fullname ?? '—',
        displayName: member.displayName ?? null,
        email: user?.email ?? null,
        phone: user?.phone ?? null,
        staff: Boolean(user?.internal || user?.adminRole),
        banned: isBanned(member.ban, now),
        stats: { posts: member.stats?.posts ?? 0, answers: member.stats?.answers ?? 0, accepted: member.stats?.accepted ?? 0 },
      });
    }
    return result;
  }
}
