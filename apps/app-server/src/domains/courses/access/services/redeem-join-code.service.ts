import { GroupMembershipLogService } from './group-membership-log.service';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { JoinCode, JoinCodeDocument } from '../schemas/join-code.schema';
import { StudentGroup, StudentGroupDocument } from '../schemas/student-group.schema';
import { LearningEvents } from 'src/domains/events/events/emitters';

@Injectable()
export class RedeemJoinCodeService {
  private readonly logger = new Logger(RedeemJoinCodeService.name);

  constructor(
    private readonly groupMembershipLogService: GroupMembershipLogService,
    @InjectModel(JoinCode.name) private readonly codeModel: Model<JoinCodeDocument>,
    @InjectModel(StudentGroup.name) private readonly groupModel: Model<StudentGroupDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly learningEvents: LearningEvents,
  ) {}

  async execute(platformId: string, platformAccountId: string, raw: string): Promise<StudentGroupDocument> {
    const platform = new Types.ObjectId(platformId);
    const code = raw.trim().toUpperCase().replace(/[\s-]/g, '');
    const invalid = () => new BadRequestException('الكود غير صالح أو انتهى');

    if (!code) throw invalid();

    const now = new Date();
    const valid = { platform, code, disabled: false, expiresAt: { $gt: now } };

    const existing = await this.codeModel.findOne(valid).select('group').lean();
    if (!existing) throw invalid();

    const group = await this.groupModel.findOne({ _id: existing.group, platform, deleted: false });
    if (!group) throw invalid();

    const account = await this.accountModel
      .findOne({ _id: new Types.ObjectId(platformAccountId), platform, deleted: false })
      .select('groups');
    if (!account) throw invalid();

    if (account.groups.some((id) => String(id) === String(group._id))) return group;

    const claimed = await this.codeModel.findOneAndUpdate(
      { ...valid, $expr: { $lt: ['$uses', '$maxUses'] } },
      { $inc: { uses: 1 } },
      { new: true },
    );
    if (!claimed) throw invalid();

    await this.accountModel.updateOne({ _id: account._id }, { $addToSet: { groups: group._id } });
    await this.groupMembershipLogService.open(platform, group._id as Types.ObjectId, [account._id as Types.ObjectId], 'join_code');

    this.learningEvents.enrollmentGranted({
      platform,
      platformAccount: account._id as Types.ObjectId,
      source: 'join_code',
      ref: group._id as Types.ObjectId,
    });

    this.logger.log(`join code redeemed · platform=${platformId} group=${String(group._id)} uses=${claimed.uses}/${claimed.maxUses}`);
    return group;
  }
}
