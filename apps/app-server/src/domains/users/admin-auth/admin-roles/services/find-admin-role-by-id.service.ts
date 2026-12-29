import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { AdminRole, AdminRoleDocument } from '../schemas/admin-role.schema';

@Injectable()
export class FindAdminRoleByIdService {
  constructor(
    @InjectModel(AdminRole.name) private readonly roleModel: Model<AdminRoleDocument>,
  ) {}

  async execute(roleId: string): Promise<AdminRoleDocument> {
    const query = resolveIdQuery(roleId);
    if (!query) throw new NotFoundException('الدور غير موجود');

    const role = await this.roleModel.findOne({ ...query, deleted: false });
    if (!role) throw new NotFoundException('الدور غير موجود');

    return role;
  }
}
