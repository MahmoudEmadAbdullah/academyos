import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlatformRoleByIdService } from '../../platform-roles/services';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class InviteMemberService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    private readonly findPlatformRoleByIdService: FindPlatformRoleByIdService,
  ) {}

  async execute(input: { platform: string; user: string; role: string; invitedBy: string }): Promise<PlatformPermissionDocument> {
    const role = await this.findPlatformRoleByIdService.execute(input.role);

    if (role.key === PlatformRoleKey.OWNER) {
      throw new ForbiddenException('لا يمكن دعوة عضو بدور المالك');
    }
    if (role.platform && String(role.platform) !== input.platform) {
      throw new ForbiddenException('هذا الدور لا ينتمي لهذه المنصة');
    }

    const platform = new Types.ObjectId(input.platform);
    const user = new Types.ObjectId(input.user);

    const existing = await this.permissionModel.findOne({ platform, user, deleted: false });
    if (existing && existing.status !== PlatformPermissionStatus.REJECTED) {
      throw new ConflictException('هذا المستخدم عضو بالفعل أو مدعو');
    }

    if (existing) {
      existing.role = role._id as Types.ObjectId;
      existing.status = PlatformPermissionStatus.PENDING;
      existing.invitedBy = new Types.ObjectId(input.invitedBy);
      existing.acceptedAt = null;
      return existing.save();
    }

    return this.permissionModel.create({
      platform,
      user,
      role: role._id,
      status: PlatformPermissionStatus.PENDING,
      invitedBy: new Types.ObjectId(input.invitedBy),
    });
  }
}
