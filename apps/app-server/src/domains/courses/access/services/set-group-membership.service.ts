import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { FindStudentGroupService } from './find-student-group.service';
import { GroupMembershipLogService } from './group-membership-log.service';

@Injectable()
export class SetGroupMembershipService {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly groupMembershipLogService: GroupMembershipLogService,
  ) {}

  async execute(
    platformId: string,
    groupId: string,
    studentIds: string[],
    member: boolean,
    options: { source?: string; by?: string | null; reason?: string } = {},
  ): Promise<number> {
    if (!studentIds.length) return 0;
    if (studentIds.some((id) => !Types.ObjectId.isValid(id))) throw new BadRequestException('طالب غير صالح');

    const group = await this.findStudentGroupService.execute(platformId, groupId);
    const ids = studentIds.map((id) => new Types.ObjectId(id));

    const changing = await this.model
      .find({
        _id: { $in: ids },
        platform: group.platform,
        deleted: false,
        groups: member ? { $ne: group._id } : group._id,
      })
      .distinct('_id');
    if (!changing.length) return 0;

    const result = await this.model.updateMany(
      { _id: { $in: changing }, platform: group.platform, deleted: false },
      member ? { $addToSet: { groups: group._id } } : { $pull: { groups: group._id } },
    );

    if (member) await this.groupMembershipLogService.open(group.platform, group._id as Types.ObjectId, changing, options.source ?? 'manual', options.by);
    else await this.groupMembershipLogService.close(group.platform, group._id as Types.ObjectId, changing, options.reason ?? 'manual');
    return result.modifiedCount;
  }

  async move(platformId: string, studentIds: string[], fromGroup: string, toGroup: string, by?: string | null): Promise<number> {
    if (fromGroup === toGroup) throw new BadRequestException('يُرجى اختيار مجموعة مختلفة');
    await this.findStudentGroupService.execute(platformId, toGroup);
    const moved = await this.execute(platformId, fromGroup, studentIds, false, { reason: 'moved' });
    await this.execute(platformId, toGroup, studentIds, true, { source: 'moved', by });
    return moved;
  }
}
