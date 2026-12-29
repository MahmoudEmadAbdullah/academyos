import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';
import { PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class EnsureSystemRolesService {
  private readonly logger = new Logger(EnsureSystemRolesService.name);

  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
  ) {}

  async execute(): Promise<void> {
    const exists = await this.roleModel.exists({ key: PlatformRoleKey.OWNER, system: true });
    if (exists) return;

    await this.roleModel.create({
      platform: null,
      key: PlatformRoleKey.OWNER,
      system: true,
      title: 'المالك',
      description: 'صلاحيات كاملة على المنصة',
      actions: [],
    });

    this.logger.log(`✅ platform role ${PlatformRoleKey.OWNER} created`);
  }
}
