import { BadRequestException, Injectable } from '@nestjs/common';
import { PlatformDomainDocument } from '../schemas/platform-domain.schema';
import { FindPlatformDomainByIdService } from './find-platform-domain-by-id.service';

@Injectable()
export class TogglePlatformDomainService {
  constructor(private readonly findPlatformDomainByIdService: FindPlatformDomainByIdService) {}

  async execute(id: string, platformId: string, enabled: boolean): Promise<PlatformDomainDocument> {
    const row = await this.findPlatformDomainByIdService.execute(id, platformId);
    if (!row.verified) throw new BadRequestException('الدومين غير متحقق');
    if (row.primary && !enabled) throw new BadRequestException('لا يمكن تعطيل الدومين الأساسي');

    row.enabled = enabled;
    return row.save();
  }
}
