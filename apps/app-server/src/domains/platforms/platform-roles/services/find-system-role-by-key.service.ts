import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';
import { PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class FindSystemRoleByKeyService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
  ) {}

  async execute(key: PlatformRoleKey): Promise<PlatformRoleDocument> {
    const role = await this.roleModel.findOne({ key, system: true, deleted: false });
    if (!role) throw new NotFoundException(`الدور النظامي ${key} غير موجود`);
    return role;
  }
}
