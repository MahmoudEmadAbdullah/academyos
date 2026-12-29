import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformMediaService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiFindPlatformMediaInput } from '../inputs/media.inputs';
import { ApiMediaListResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformMediaQuery {
  constructor(private readonly findPlatformMediaService: FindPlatformMediaService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_READ)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Query(() => ApiMediaListResponse, { name: 'platformMedia' })
  async platformMedia(
    @Args('input', { type: () => ApiFindPlatformMediaInput, nullable: true }) input: ApiFindPlatformMediaInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ) {
    const result = await this.findPlatformMediaService.execute(String(platform._id), input ?? {});
    return { success: true, message: 'تم جلب الملفات', ...result };
  }
}
