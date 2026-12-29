import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityMember, CommunityMemberDocument, CommunityModerationLog, CommunityModerationLogDocument } from 'src/domains/community/community/schemas';
import { banUntil } from 'src/domains/community/community/utils/community.util';
import { User, UserDocument } from 'src/domains/users/users/schemas/user.schema';
import {
  COMMUNITY_BAN_DURATIONS,
  COMMUNITY_LIMITS,
  CommunityBanDuration,
} from '@academyos/constants';

@Injectable()
export class BanCommunityMemberService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(input: { member: string; duration: CommunityBanDuration; reason: string }, adminId: string) {
    if (!(COMMUNITY_BAN_DURATIONS as readonly string[]).includes(input.duration)) throw new BadRequestException('مدّة الحظر غير صالحة');
    const reason = input.reason?.trim().slice(0, COMMUNITY_LIMITS.adminNote);
    if (!reason) throw new BadRequestException('يُرجى كتابة سبب الحظر');

    const member = isValidObjectId(input.member) ? await this.memberModel.findById(new Types.ObjectId(input.member)) : null;
    if (!member) throw new NotFoundException('العضو غير موجود');
    if (String(member.user) === adminId) throw new ForbiddenException('لا يمكنك حظر نفسك');
    const user = await this.userModel.findById(member.user).select('internal adminRole').lean();
    if (user?.internal || user?.adminRole) throw new ForbiddenException('لا يمكن حظر عضو من فريق أكاديمي أو إس');

    const ban = banUntil(input.duration, new Date());
    await this.memberModel.updateOne({ _id: member._id }, { $set: { ban: { ...ban, reason, by: new Types.ObjectId(adminId), at: new Date() } } });
    await this.logModel.create({ targetType: 'member', target: member._id, member: member._id, action: 'ban', by: 'admin', admin: new Types.ObjectId(adminId), note: `${input.duration} · ${reason}` });
  }

  async lift(memberId: string, adminId: string) {
    const member = isValidObjectId(memberId) ? await this.memberModel.findOneAndUpdate({ _id: new Types.ObjectId(memberId), ban: { $ne: null } }, { $set: { ban: null } }) : null;
    if (!member) throw new NotFoundException('العضو غير محظور');
    await this.logModel.create({ targetType: 'member', target: member._id, member: member._id, action: 'unban', by: 'admin', admin: new Types.ObjectId(adminId) });
  }
}
