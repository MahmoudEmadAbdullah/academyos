import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { ConfirmMediaUploadService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiConfirmMediaUploadInput } from '../inputs/media.inputs';
import { ApiMediaResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class ConfirmMediaUploadMutation {
  constructor(private readonly confirmMediaUploadService: ConfirmMediaUploadService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Mutation(() => ApiMediaResponse, { name: 'confirmMediaUpload' })
  async confirmMediaUpload(@Args('input') input: ApiConfirmMediaUploadInput, @CurrentPlatform() platform: PlatformDocument) {
    const { media: mediaId, ...dims } = input;
    const media = await this.confirmMediaUploadService.execute(mediaId, String(platform._id), dims);
    return { success: true, message: 'تم تأكيد الملف', media };
  }
}
