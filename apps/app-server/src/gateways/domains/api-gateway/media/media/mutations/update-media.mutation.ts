import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UpdateMediaService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiUpdateMediaInput } from '../inputs/media.inputs';
import { ApiMediaResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class UpdateMediaMutation {
  constructor(private readonly updateMediaService: UpdateMediaService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Mutation(() => ApiMediaResponse, { name: 'updateMedia' })
  async updateMedia(@Args('input') input: ApiUpdateMediaInput, @CurrentPlatform() platform: PlatformDocument) {
    const { media: mediaId, ...data } = input;
    const media = await this.updateMediaService.execute(mediaId, String(platform._id), data);
    return { success: true, message: 'تم تعديل الملف', media };
  }
}
