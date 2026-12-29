import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminRole, AdminRoleDocument } from '../schemas/admin-role.schema';
import { CreateAdminRoleDto } from '../dto/create-admin-role.dto';
import { ValidateAdminScopesService } from '../../admin-scopes/services/validate-admin-scopes.service';

import { AdminActor, assertCanGrant } from '../../utils/admin-rules.util';

@Injectable()
export class CreateAdminRoleService {
  constructor(
    @InjectModel(AdminRole.name) private readonly roleModel: Model<AdminRoleDocument>,
    private readonly validateAdminScopesService: ValidateAdminScopesService,
  ) {}

  async execute(data: CreateAdminRoleDto, actor: AdminActor): Promise<AdminRoleDocument> {
    const name = data.name.trim().toUpperCase();

    const exists = await this.roleModel.exists({ name, deleted: false });
    if (exists) throw new ConflictException('يوجد دور بنفس الاسم');

    const scopes = this.validateAdminScopesService.execute(data.scopes ?? []);
    assertCanGrant(actor, { isSuperAdmin: false, scopes });

    return this.roleModel.create({ name, description: data.description ?? '', scopes });
  }
}
