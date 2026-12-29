import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';

@Injectable()
export class FindPlatformRoleByIdService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
  ) {}

  async execute(roleId: string): Promise<PlatformRoleDocument> {
    const query = resolveIdQuery(roleId);
    if (!query) throw new NotFoundException('الدور غير موجود');

    const role = await this.roleModel.findOne({ ...query, deleted: false });
    if (!role) throw new NotFoundException('الدور غير موجود');
    return role;
  }
}
