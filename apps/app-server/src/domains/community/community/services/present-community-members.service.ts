import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { User, UserDocument } from 'src/domains/users/users/schemas/user.schema';
import { CommunityMember, CommunityMemberDocument } from '../schemas';

export interface PublicCommunityMember {
  _id: string;
  name: string;
  avatarUrl: string | null;
  staff: boolean;
  platform: { name: string; url: string } | null;
  headline: string | null;
  stats: { posts: number; answers: number; accepted: number };
  counts: { followers: number; following: number };
}

@Injectable()
export class PresentCommunityMembersService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
  ) {}

  async execute(ids: unknown[]): Promise<Map<string, PublicCommunityMember>> {
    const unique = [...new Set(ids.filter(Boolean).map(String))];
    const result = new Map<string, PublicCommunityMember>();
    if (!unique.length) return result;

    const members = await this.memberModel.find({ _id: { $in: unique.map((id) => new Types.ObjectId(id)) } }).select('user displayName showcasePlatform stats headline counts').lean();
    const [users, platforms] = await Promise.all([
      this.userModel.find({ _id: { $in: members.map((row) => row.user) } }).select('fullname avatar internal adminRole'),
      this.platformModel.find({ _id: { $in: members.map((row) => row.showcasePlatform).filter(Boolean) }, deleted: false }).select('name subdomain owner'),
    ]);
    const userById = new Map(users.map((user) => [String(user._id), user]));
    const platformById = new Map(platforms.map((platform) => [String(platform._id), platform]));

    for (const member of members) {
      const user = userById.get(String(member.user));
      const platform = member.showcasePlatform ? platformById.get(String(member.showcasePlatform)) : undefined;
      result.set(String(member._id), {
        _id: String(member._id),
        name: member.displayName || user?.fullname || '—',
        avatarUrl: (user?.get('avatarUrl') as string | null) ?? null,
        staff: Boolean(user?.internal || user?.adminRole),
        platform: platform && String(platform.owner) === String(member.user) ? { name: platform.name, url: String(platform.get('url')) } : null,
        headline: member.headline ?? null,
        stats: { posts: member.stats?.posts ?? 0, answers: member.stats?.answers ?? 0, accepted: member.stats?.accepted ?? 0 },
        counts: { followers: member.counts?.followers ?? 0, following: member.counts?.following ?? 0 },
      });
    }
    return result;
  }
}
