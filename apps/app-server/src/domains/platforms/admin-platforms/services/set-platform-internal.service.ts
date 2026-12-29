import { Injectable } from '@nestjs/common';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { FindPlatformByIdService } from '../../platforms/services';

@Injectable()
export class SetPlatformInternalService {
  constructor(private readonly findPlatformByIdService: FindPlatformByIdService) {}

  async execute(platformId: string, internal: boolean): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);
    platform.internal = internal;
    await platform.save();
    return platform.populate({ path: 'owner', select: 'fullname email phone' });
  }
}
