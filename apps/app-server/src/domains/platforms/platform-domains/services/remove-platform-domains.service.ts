import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class RemovePlatformDomainsService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
  ) {}

  async execute(platformId: string | Types.ObjectId): Promise<number> {
    const result = await this.model.updateMany(
      { platform: new Types.ObjectId(String(platformId)), deleted: false },
      { $set: { deleted: true, enabled: false, primary: false } },
    );
    return result.modifiedCount;
  }
}
