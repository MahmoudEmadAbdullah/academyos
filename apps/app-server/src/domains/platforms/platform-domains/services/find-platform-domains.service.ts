import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class FindPlatformDomainsService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
  ) {}

  execute(platformId: string): Promise<PlatformDomainDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ primary: -1, createdAt: 1 })
      .exec();
  }
}
