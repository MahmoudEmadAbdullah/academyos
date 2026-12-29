import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class FindVerifiedDomainService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
  ) {}

  execute(domain: string): Promise<PlatformDomainDocument | null> {
    return this.model.findOne({ domain: domain.toLowerCase(), verified: true, enabled: true, deleted: false }).exec();
  }
}
