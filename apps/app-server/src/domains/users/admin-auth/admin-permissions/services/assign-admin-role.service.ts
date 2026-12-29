import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserDocument } from '../../../users/schemas/user.schema';
import { FindUserByIdService } from '../../../users/services';
import { CountUsersByAdminRoleService, SetUserAdminRoleService } from '../../../admin-users/services';
import { FindAdminRoleByIdService } from '../../admin-roles/services';
import { AdminRoleDocument } from '../../admin-roles/schemas/admin-role.schema';
import { AdminActor, RoleLike, assertCanAssign } from '../../utils/admin-rules.util';
import { AssignAdminRoleDto } from '../dto/assign-admin-role.dto';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

export const toRoleLike = (role: AdminRoleDocument): RoleLike => ({
  id: String(role._id),
  isSuperAdmin: role.name === SUPER_ADMIN_ROLE,
  scopes: role.scopes,
});

@Injectable()
export class AssignAdminRoleService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
    private readonly countUsersByAdminRoleService: CountUsersByAdminRoleService,
    private readonly setUserAdminRoleService: SetUserAdminRoleService,
  ) {}

  async execute(data: AssignAdminRoleDto, actor: AdminActor): Promise<UserDocument> {
    const user = await this.findUserByIdService.execute(data.user);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const next = await this.findAdminRoleByIdService.execute(data.role);
    const current = user.adminRole
      ? await this.findAdminRoleByIdService.execute(String(user.adminRole)).catch(() => null)
      : null;

    assertCanAssign(actor, String(user._id), toRoleLike(next), current ? toRoleLike(current) : null);

    if (current?.name === SUPER_ADMIN_ROLE && next.name !== SUPER_ADMIN_ROLE) {
      const remaining = await this.countUsersByAdminRoleService.execute(String(current._id));
      if (remaining <= 1) throw new ForbiddenException('لا يمكن تغيير دور آخر SUPER_ADMIN في النظام');
    }

    return this.setUserAdminRoleService.execute(data.user, String(next._id));
  }
}
