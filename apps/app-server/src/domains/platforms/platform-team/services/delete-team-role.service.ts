import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformRole, PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import { TeamActor, assertCanGrant } from '../utils/team-rules.util';
import { PlatformInvitationStatus } from '@academyos/enums';

@Injectable()
export class DeleteTeamRoleService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
  ) {}

  async execute(platformId: string, actor: TeamActor, roleId: string): Promise<PlatformRoleDocument> {
    const platform = new Types.ObjectId(platformId);
    const role = Types.ObjectId.isValid(roleId)
      ? await this.roleModel.findOne({ _id: new Types.ObjectId(roleId), platform, system: false, deleted: false })
      : null;
    if (!role) throw new NotFoundException('الدور غير موجود');

    if (String(role._id) === actor.roleId) {
      throw new ForbiddenException({ code: 'OWN_ROLE', message: 'لا يمكنك حذف الدور المُسنَد إليك' });
    }
    assertCanGrant(actor, role.actions);

    const [members, invitations] = await Promise.all([
      this.permissionModel.countDocuments({ platform, role: role._id, deleted: false }),
      this.invitationModel.countDocuments({
        platform,
        role: role._id,
        status: PlatformInvitationStatus.PENDING,
        expiresAt: { $gt: new Date() },
      }),
    ]);
    if (members || invitations) {
      throw new ConflictException({
        code: 'ROLE_IN_USE',
        message: `هذا الدور مُسنَد إلى ${members} من الأعضاء و${invitations} من الدعوات المعلّقة — يُرجى نقلهم إلى دور آخر أولًا`,
      });
    }

    role.deleted = true;
    return role.save();
  }
}
