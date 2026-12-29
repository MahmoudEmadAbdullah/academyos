import { ForbiddenException, Injectable } from '@nestjs/common';
import { FindUserByIdService } from '../../../users/services';
import { FindAdminRoleByIdService } from '../../admin-roles/services/find-admin-role-by-id.service';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

export interface ResolvedAdminScopes {
  roleId: string;
  roleName: string;
  isSuperAdmin: boolean;
  scopes: AdminScope[];
}

@Injectable()
export class ResolveAdminScopesService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
  ) {}

  async execute(userId: string): Promise<ResolvedAdminScopes> {
    const user = await this.findUserByIdService.execute(userId);

    if (!user?.adminRole) {
      throw new ForbiddenException('المستخدم ليس مشرفًا');
    }

    const role = await this.findAdminRoleByIdService.execute(String(user.adminRole));
    const isSuperAdmin = role.name === SUPER_ADMIN_ROLE;

    return {
      roleId: String(role._id),
      roleName: role.name,
      isSuperAdmin,
      scopes: isSuperAdmin ? Object.values(AdminScope) : (role.scopes as AdminScope[]),
    };
  }
}
