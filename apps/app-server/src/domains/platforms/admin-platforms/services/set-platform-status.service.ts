import { Injectable } from '@nestjs/common';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { FindPlatformByIdService } from '../../platforms/services';
import { PlatformStatus } from '@academyos/enums';

@Injectable()
export class SetPlatformStatusService {
  constructor(private readonly findPlatformByIdService: FindPlatformByIdService) {}

  async execute(platformId: string, status: PlatformStatus): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    platform.status = status;
    return platform.save();
  }
}
