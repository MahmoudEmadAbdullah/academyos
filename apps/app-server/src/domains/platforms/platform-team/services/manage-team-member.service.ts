import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformRole, PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { TeamActor, assertCanGrant } from '../utils/team-rules.util';
import { PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

type Populated = PlatformPermissionDocument & { role: PlatformRoleDocument };

@Injectable()
export class ManageTeamMemberService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
  ) {}

  async changeRole(platformId: string, actor: TeamActor, memberId: string, roleId: string): Promise<Populated> {
    const member = await this.manageable(platformId, actor, memberId);

    const role = Types.ObjectId.isValid(roleId)
      ? await this.roleModel.findOne({
          _id: new Types.ObjectId(roleId),
          platform: new Types.ObjectId(platformId),
          system: false,
          deleted: false,
        })
      : null;
    if (!role) throw new NotFoundException('الدور غير موجود');
    assertCanGrant(actor, role.actions);

    const previous = (member.role as unknown as { title?: string } | null)?.title ?? null;
    noteAudit({ changes: [{ field: 'role', before: previous, after: role.title }] });
    member.role = role._id as never;
    await member.save();
    return (await member.populate('role')) as Populated;
  }

  async remove(platformId: string, actor: TeamActor, memberId: string): Promise<void> {
    const member = await this.manageable(platformId, actor, memberId);
    member.status = PlatformPermissionStatus.REMOVED;
    member.deleted = true;
    await member.save();
  }

  async leave(platformId: string, userId: string): Promise<void> {
    const member = (await this.permissionModel
      .findOne({ platform: new Types.ObjectId(platformId), user: new Types.ObjectId(userId), deleted: false })
      .populate('role')) as Populated | null;
    if (!member) throw new NotFoundException('لست عضوًا في هذه المنصّة');
    if (member.role?.key === PlatformRoleKey.OWNER) {
      throw new ForbiddenException('لا يمكن لمالك المنصّة مغادرتها');
    }

    member.status = PlatformPermissionStatus.REMOVED;
    member.deleted = true;
    await member.save();
  }

  private async manageable(platformId: string, actor: TeamActor, memberId: string): Promise<Populated> {
    const member = Types.ObjectId.isValid(memberId)
      ? ((await this.permissionModel
          .findOne({ _id: new Types.ObjectId(memberId), platform: new Types.ObjectId(platformId), deleted: false })
          .populate('role')) as Populated | null)
      : null;
    if (!member) throw new NotFoundException('العضو غير موجود في هذه المنصّة');

    if (member.role?.key === PlatformRoleKey.OWNER) {
      throw new ForbiddenException('لا يمكن تعديل مالك المنصّة أو إزالته');
    }
    if (String(member.user) === actor.userId) {
      throw new ForbiddenException({ code: 'SELF', message: 'لا يمكنك تعديل عضويتك — يمكنك مغادرة المنصّة من قائمة منصّاتك' });
    }
    assertCanGrant(actor, member.role?.actions ?? []);
    return member;
  }
}
