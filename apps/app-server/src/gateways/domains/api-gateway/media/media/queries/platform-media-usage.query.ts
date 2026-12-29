import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { GetPlatformMediaUsageService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { ApiMediaUsageResponse } from '../models/media.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformMediaUsageQuery {
  constructor(
    private readonly getPlatformMediaUsageService: GetPlatformMediaUsageService,
    private readonly s3: AwsS3Service,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEDIA_READ)
  @CourseScoped('مساحة المنصّة رقم مش بيانات — المدرّس بيشوف الباقي قبل ما يرفع')
  @Query(() => ApiMediaUsageResponse, { name: 'platformMediaUsage' })
  async platformMediaUsage(@CurrentPlatform() platform: PlatformDocument) {
    const usage = await this.getPlatformMediaUsageService.execute(String(platform._id));

    return {
      success: true,
      message: 'تم جلب استهلاك التخزين',
      usage: { ...usage, uploadsEnabled: this.s3.isConfigured },
    };
  }
}
