import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserDocument } from '../../../users/schemas/user.schema';
import { FindUserByIdService } from '../../../users/services';
import {
  CountUsersByAdminRoleService,
  SetUserAdminRoleService,
} from '../../../admin-users/services';
import { FindAdminRoleByIdService } from '../../admin-roles/services';
import { AdminActor, assertCanRevoke } from '../../utils/admin-rules.util';
import { toRoleLike } from './assign-admin-role.service';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

@Injectable()
export class RevokeAdminRoleService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
    private readonly countUsersByAdminRoleService: CountUsersByAdminRoleService,
    private readonly setUserAdminRoleService: SetUserAdminRoleService,
  ) {}

  async execute(userId: string, actor: AdminActor): Promise<UserDocument> {
    const user = await this.findUserByIdService.execute(userId);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    if (!user.adminRole) return user;

    const role = await this.findAdminRoleByIdService.execute(String(user.adminRole));
    assertCanRevoke(actor, String(user._id), toRoleLike(role));

    if (role.name === SUPER_ADMIN_ROLE) {
      const remaining = await this.countUsersByAdminRoleService.execute(String(role._id));
      if (remaining <= 1) {
        throw new ForbiddenException('لا يمكن إزالة آخر SUPER_ADMIN في النظام');
      }
    }

    return this.setUserAdminRoleService.execute(userId, null);
  }
}
