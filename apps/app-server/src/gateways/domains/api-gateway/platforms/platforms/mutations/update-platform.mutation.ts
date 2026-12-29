import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { SetCenterFeatureService, UpdatePlatformService } from 'src/domains/platforms/platforms/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiUpdatePlatformInput } from '../inputs/platform.inputs';
import { ApiPlatformResponse } from '../models/platform.model';
import { CenterFeature, PlatformAction } from '@academyos/enums';

@Resolver()
export class UpdatePlatformMutation {
  constructor(
    private readonly updatePlatformService: UpdatePlatformService,
    private readonly setCenterFeatureService: SetCenterFeatureService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SETTINGS_WRITE)
  @Mutation(() => ApiPlatformResponse, { name: 'updatePlatform' })
  async updatePlatform(@Args('input') input: ApiUpdatePlatformInput, @CurrentPlatform() current: PlatformDocument) {
    const platform = await this.updatePlatformService.execute(String(current._id), input);
    return { success: true, message: 'تم تعديل المنصة', platform };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SETTINGS_WRITE)
  @Mutation(() => BaseResponse, { name: 'setCenterFeature', description: 'تشغيل الحضور الإلكتروني أو خدمة أولياء الأمور أو قفلهما' })
  async setCenterFeature(
    @Args('feature', { type: () => CenterFeature }) feature: CenterFeature,
    @Args('enabled') enabled: boolean,
    @CurrentPlatform() current: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.setCenterFeatureService.execute(String(current._id), feature, enabled);
    await this.purgePlatformCacheService.execute(String(current._id));
    return { success: true, message: enabled ? 'تم تشغيل الميزة' : 'تم إيقاف الميزة' };
  }
}
