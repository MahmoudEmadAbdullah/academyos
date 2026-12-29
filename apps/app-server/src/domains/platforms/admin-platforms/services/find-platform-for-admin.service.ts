import { Injectable } from '@nestjs/common';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { FindPlatformByIdService } from '../../platforms/services';

@Injectable()
export class FindPlatformForAdminService {
  constructor(private readonly findPlatformByIdService: FindPlatformByIdService) {}

  async execute(platformId: string): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    return platform.populate({ path: 'owner', select: 'fullname email phone' });
  }
}
