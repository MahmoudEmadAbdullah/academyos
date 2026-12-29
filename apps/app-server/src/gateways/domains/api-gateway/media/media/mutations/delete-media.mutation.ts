import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DeleteMediaService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiMediaResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class DeleteMediaMutation {
  constructor(private readonly deleteMediaService: DeleteMediaService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformMediaService · AssertMediaBelongsToPlatformService (currentScopedUser) — ملفاته وملفات دروسه')
  @Mutation(() => ApiMediaResponse, { name: 'deleteMedia' })
  async deleteMedia(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const media = await this.deleteMediaService.execute(id, String(platform._id));
    return { success: true, message: 'تم حذف الملف', media };
  }
}
