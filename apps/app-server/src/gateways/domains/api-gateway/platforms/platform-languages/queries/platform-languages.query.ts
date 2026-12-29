import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { FindPlatformLanguagesService } from 'src/domains/platforms/platform-languages/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiPlatformLanguagesResponse } from '../models/platform-language.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformLanguagesQuery {
  constructor(private readonly findPlatformLanguagesService: FindPlatformLanguagesService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_READ)
  @Query(() => ApiPlatformLanguagesResponse, { name: 'platformLanguages' })
  async platformLanguages(@CurrentPlatform() platform: PlatformDocument) {
    const data = await this.findPlatformLanguagesService.execute(String(platform._id));
    return { success: true, message: 'تم جلب لغات المنصة', data };
  }
}
