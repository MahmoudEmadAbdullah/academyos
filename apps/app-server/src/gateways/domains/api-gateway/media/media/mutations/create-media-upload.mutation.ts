import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { CreateMediaUploadService } from 'src/domains/media/media/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiCreateMediaUploadInput } from '../inputs/media.inputs';
import { ApiMediaUploadResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class CreateMediaUploadMutation {
  constructor(
    private readonly createMediaUploadService: CreateMediaUploadService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Mutation(() => ApiMediaUploadResponse, {
    name: 'createMediaUpload',
    description: 'بيرجّع presigned URL — ارفع الملف عليه بـ PUT ثم نادِ confirmMediaUpload',
  })
  async createMediaUpload(
    @Args('input') input: ApiCreateMediaUploadInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ) {
    await this.platformEntitlementsService.requireLimit(platform, 'storage_mb', Math.ceil(input.sizeInBytes / (1024 * 1024)));

    const result = await this.createMediaUploadService.execute({
      ...input,
      platform: String(platform._id),
      uploadedBy: userId,
    });
    return { success: true, message: 'ارفع الملف على uploadUrl ثم أكّد', ...result };
  }
}
