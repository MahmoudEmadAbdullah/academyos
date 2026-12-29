import { Injectable } from '@nestjs/common';
import { PlatformDomainDocument } from '../schemas/platform-domain.schema';
import { FindPlatformDomainByIdService } from './find-platform-domain-by-id.service';

@Injectable()
export class RemovePlatformDomainService {
  constructor(private readonly findPlatformDomainByIdService: FindPlatformDomainByIdService) {}

  async execute(id: string, platformId: string): Promise<PlatformDomainDocument> {
    const row = await this.findPlatformDomainByIdService.execute(id, platformId);
    row.deleted = true;
    row.enabled = false;
    row.primary = false;
    return row.save();
  }
}
