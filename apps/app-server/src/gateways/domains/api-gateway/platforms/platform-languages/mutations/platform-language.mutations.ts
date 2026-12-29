import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  AddPlatformLanguageService,
  SetDefaultPlatformLanguageService,
  TogglePlatformLanguagePublishService,
  RemovePlatformLanguageService,
} from 'src/domains/platforms/platform-languages/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { ApiAddPlatformLanguageInput, ApiTogglePlatformLanguageInput } from '../inputs/platform-language.inputs';
import { ApiPlatformLanguageResponse } from '../models/platform-language.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AddPlatformLanguageMutation {
  constructor(
    private readonly service: AddPlatformLanguageService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiPlatformLanguageResponse, { name: 'addPlatformLanguage' })
  async addPlatformLanguage(@Args('input') input: ApiAddPlatformLanguageInput, @CurrentPlatform() platform: PlatformDocument) {
    const platformLanguage = await this.service.execute({ ...input, platform: String(platform._id) });
    void this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تمت إضافة اللغة', platformLanguage };
  }
}

@Resolver()
export class SetDefaultPlatformLanguageMutation {
  constructor(
    private readonly service: SetDefaultPlatformLanguageService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiPlatformLanguageResponse, { name: 'setDefaultPlatformLanguage' })
  async setDefaultPlatformLanguage(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const platformLanguage = await this.service.execute(id, String(platform._id));
    void this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم تعيين اللغة الافتراضية', platformLanguage };
  }
}

@Resolver()
export class TogglePlatformLanguageMutation {
  constructor(
    private readonly service: TogglePlatformLanguagePublishService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiPlatformLanguageResponse, { name: 'togglePlatformLanguage' })
  async togglePlatformLanguage(@Args('input') input: ApiTogglePlatformLanguageInput, @CurrentPlatform() platform: PlatformDocument) {
    const platformLanguage = await this.service.execute(input.platformLanguage, String(platform._id), input.published);
    void this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: input.published ? 'تم نشر اللغة' : 'تم إلغاء نشر اللغة', platformLanguage };
  }
}

@Resolver()
export class RemovePlatformLanguageMutation {
  constructor(
    private readonly service: RemovePlatformLanguageService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiPlatformLanguageResponse, { name: 'removePlatformLanguage' })
  async removePlatformLanguage(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const platformLanguage = await this.service.execute(id, String(platform._id));
    void this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تمت إزالة اللغة', platformLanguage };
  }
}
