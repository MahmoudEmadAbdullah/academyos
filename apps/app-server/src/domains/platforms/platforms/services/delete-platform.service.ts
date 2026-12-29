import { Injectable } from '@nestjs/common';
import { RemovePlatformPermissionsService } from '../../platform-permissions/services';
import { RemovePlatformDomainsService } from '../../platform-domains/services';
import { RemovePlatformLanguagesService } from '../../platform-languages/services';
import { RemovePlatformThemesService } from 'src/domains/themes/platform-themes/services';
import { PlatformDocument } from '../schemas/platform.schema';
import { FindPlatformByIdService } from './find-platform-by-id.service';

@Injectable()
export class DeletePlatformService {
  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly removePlatformPermissionsService: RemovePlatformPermissionsService,
    private readonly removePlatformDomainsService: RemovePlatformDomainsService,
    private readonly removePlatformLanguagesService: RemovePlatformLanguagesService,
    private readonly removePlatformThemesService: RemovePlatformThemesService,
  ) {}

  async execute(platformId: string): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);

    platform.deleted = true;
    await platform.save();

    await Promise.all([
      this.removePlatformPermissionsService.execute(platform._id as any),
      this.removePlatformDomainsService.execute(platform._id as any),
      this.removePlatformLanguagesService.execute(platform._id as any),
      this.removePlatformThemesService.execute(platform._id as any),
    ]);

    return platform;
  }
}
