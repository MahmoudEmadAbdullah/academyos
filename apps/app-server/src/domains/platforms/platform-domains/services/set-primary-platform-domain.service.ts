import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';
import { FindPlatformDomainByIdService } from './find-platform-domain-by-id.service';

@Injectable()
export class SetPrimaryPlatformDomainService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
    private readonly findPlatformDomainByIdService: FindPlatformDomainByIdService,
  ) {}

  async execute(id: string, platformId: string): Promise<PlatformDomainDocument> {
    const row = await this.findPlatformDomainByIdService.execute(id, platformId);
    if (!row.verified || !row.enabled) throw new BadRequestException('يجب أن يكون النطاق موثّقًا ومفعّلًا');

    await this.model.updateMany(
      { platform: new Types.ObjectId(platformId), deleted: false },
      { $set: { primary: false } },
    );
    row.primary = true;
    return row.save();
  }
}
