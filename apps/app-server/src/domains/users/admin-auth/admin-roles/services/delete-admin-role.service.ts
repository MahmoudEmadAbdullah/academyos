import { ForbiddenException, Injectable } from '@nestjs/common';
import { ClearAdminRoleFromUsersService } from '../../../admin-users/services';
import { FindAdminRoleByIdService } from './find-admin-role-by-id.service';

import { AdminActor, assertCanEditRole } from '../../utils/admin-rules.util';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

@Injectable()
export class DeleteAdminRoleService {
  constructor(
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
    private readonly clearAdminRoleFromUsersService: ClearAdminRoleFromUsersService,
  ) {}

  async execute(roleId: string, actor: AdminActor): Promise<{ affectedUsers: number }> {
    const role = await this.findAdminRoleByIdService.execute(roleId);

    if (role.name === SUPER_ADMIN_ROLE) {
      throw new ForbiddenException('لا يمكن حذف دور SUPER_ADMIN');
    }

    assertCanEditRole(actor, { id: String(role._id), isSuperAdmin: false, scopes: role.scopes });

    role.deleted = true;
    await role.save();

    const affectedUsers = await this.clearAdminRoleFromUsersService.execute(String(role._id));
    return { affectedUsers };
  }
}
