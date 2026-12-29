import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class CountPlatformDomainsService implements OnModuleInit {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('custom_domains', (platformId) => this.execute(platformId));
  }

  execute(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: new Types.ObjectId(platformId), deleted: false });
  }
}
