import { ForbiddenException, Injectable } from '@nestjs/common';
import { AdminRoleDocument } from '../schemas/admin-role.schema';
import { UpdateAdminRoleScopesDto } from '../dto/update-admin-role-scopes.dto';
import { FindAdminRoleByIdService } from './find-admin-role-by-id.service';
import { ValidateAdminScopesService } from '../../admin-scopes/services/validate-admin-scopes.service';

import { AdminActor, assertCanEditRole } from '../../utils/admin-rules.util';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

@Injectable()
export class UpdateAdminRoleScopesService {
  constructor(
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
    private readonly validateAdminScopesService: ValidateAdminScopesService,
  ) {}

  async execute(roleId: string, data: UpdateAdminRoleScopesDto, actor: AdminActor): Promise<AdminRoleDocument> {
    const role = await this.findAdminRoleByIdService.execute(roleId);

    if (role.name === SUPER_ADMIN_ROLE) {
      throw new ForbiddenException('SUPER_ADMIN يملك كل الصلاحيات — لا يمكن تعديلها');
    }

    const next = this.validateAdminScopesService.execute(data.scopes);
    assertCanEditRole(actor, { id: String(role._id), isSuperAdmin: false, scopes: role.scopes }, next);
    role.scopes = next;
    return role.save();
  }
}
