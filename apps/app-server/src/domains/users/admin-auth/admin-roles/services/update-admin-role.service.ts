import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminRole, AdminRoleDocument } from '../schemas/admin-role.schema';
import { UpdateAdminRoleDto } from '../dto/update-admin-role.dto';
import { FindAdminRoleByIdService } from './find-admin-role-by-id.service';

import { AdminActor, assertCanEditRole } from '../../utils/admin-rules.util';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

@Injectable()
export class UpdateAdminRoleService {
  constructor(
    @InjectModel(AdminRole.name) private readonly roleModel: Model<AdminRoleDocument>,
    private readonly findAdminRoleByIdService: FindAdminRoleByIdService,
  ) {}

  async execute(roleId: string, data: UpdateAdminRoleDto, actor: AdminActor): Promise<AdminRoleDocument> {
    const role = await this.findAdminRoleByIdService.execute(roleId);
    assertCanEditRole(actor, { id: String(role._id), isSuperAdmin: role.name === SUPER_ADMIN_ROLE, scopes: role.scopes });

    if (data.name !== undefined) {
      const name = data.name.trim().toUpperCase();

      if (role.name === SUPER_ADMIN_ROLE && name !== SUPER_ADMIN_ROLE) {
        throw new ForbiddenException('لا يمكن إعادة تسمية دور SUPER_ADMIN');
      }

      const taken = await this.roleModel.exists({ name, deleted: false, _id: { $ne: role._id } });
      if (taken) throw new ConflictException('يوجد دور بنفس الاسم');

      role.name = name;
    }

    if (data.description !== undefined) role.description = data.description;

    return role.save();
  }
}
