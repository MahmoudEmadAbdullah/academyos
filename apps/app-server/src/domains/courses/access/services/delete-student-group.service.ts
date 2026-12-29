import { GroupMembershipLogService } from './group-membership-log.service';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';
import { JoinCode, JoinCodeDocument } from '../schemas/join-code.schema';
import { StudentGroup, StudentGroupDocument } from '../schemas/student-group.schema';
import { FindStudentGroupService } from './find-student-group.service';

@Injectable()
export class DeleteStudentGroupService {
  private readonly logger = new Logger(DeleteStudentGroupService.name);

  constructor(
    private readonly groupMembershipLogService: GroupMembershipLogService,
    @InjectModel(StudentGroup.name) private readonly groupModel: Model<StudentGroupDocument>,
    @InjectModel(Entitlement.name) private readonly entitlementModel: Model<EntitlementDocument>,
    @InjectModel(JoinCode.name) private readonly codeModel: Model<JoinCodeDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findStudentGroupService: FindStudentGroupService,
  ) {}

  async execute(platformId: string, id: string): Promise<StudentGroupDocument> {
    const group = await this.findStudentGroupService.execute(platformId, id);

    await this.entitlementModel.updateMany(
      { platform: group.platform, group: group._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    await this.codeModel.updateMany({ platform: group.platform, group: group._id }, { $set: { disabled: true } });
    await this.accountModel.updateMany(
      { platform: group.platform, groups: group._id },
      { $pull: { groups: group._id } },
    );
    await this.groupMembershipLogService.close(group.platform, String(group._id), 'all', 'group_deleted');

    group.deleted = true;
    await group.save();

    this.logger.log(`group deleted · platform=${platformId} group=${String(group._id)}`);
    return group;
  }
}
