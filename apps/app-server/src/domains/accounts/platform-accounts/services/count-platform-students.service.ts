import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import { PlatformAccount, PlatformAccountDocument } from '../schemas/platform-account.schema';

@Injectable()
export class CountPlatformStudentsService implements OnModuleInit {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('students', (platformId) => this.execute(platformId));
  }

  execute(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: new Types.ObjectId(platformId), deleted: false });
  }
}
