import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';

@Injectable()
export class CountCustomRolesService implements OnModuleInit {
  constructor(
    @InjectModel(PlatformRole.name) private readonly model: Model<PlatformRoleDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('custom_roles', (platformId) => this.execute(platformId));
  }

  execute(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: new Types.ObjectId(platformId), system: false, deleted: false });
  }
}
