import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { AssertMediaBelongsToPlatformService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiMediaResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class MediaQuery {
  constructor(private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_READ)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Query(() => ApiMediaResponse, { name: 'media' })
  async media(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const media = await this.assertMediaBelongsToPlatformService.execute(id, String(platform._id));
    return { success: true, message: 'تم جلب الملف', media };
  }
}
