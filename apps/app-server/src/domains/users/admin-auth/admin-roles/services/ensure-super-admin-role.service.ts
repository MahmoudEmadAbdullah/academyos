import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminRole, AdminRoleDocument } from '../schemas/admin-role.schema';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

@Injectable()
export class EnsureSuperAdminRoleService {
  private readonly logger = new Logger(EnsureSuperAdminRoleService.name);

  constructor(
    @InjectModel(AdminRole.name) private readonly roleModel: Model<AdminRoleDocument>,
  ) {}

  async execute(): Promise<AdminRoleDocument> {
    const existing = await this.roleModel.findOne({ name: SUPER_ADMIN_ROLE, deleted: false });
    if (existing) return existing;

    const role = await this.roleModel.create({
      name: SUPER_ADMIN_ROLE,
      description: 'صلاحيات كاملة على كل النظام',
      scopes: [],
    });

    this.logger.log(`✅ ${SUPER_ADMIN_ROLE} role created`);
    return role;
  }
}
