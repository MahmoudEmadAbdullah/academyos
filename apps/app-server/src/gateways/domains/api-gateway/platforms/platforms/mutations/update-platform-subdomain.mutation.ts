import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UpdatePlatformSubdomainService } from 'src/domains/platforms/platforms/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformResponse } from '../models/platform.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class UpdatePlatformSubdomainMutation {
  constructor(private readonly updatePlatformSubdomainService: UpdatePlatformSubdomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SETTINGS_WRITE)
  @Mutation(() => ApiPlatformResponse, {
    name: 'updatePlatformSubdomain',
    description: 'مرة كل 30 يوم — بعدها الفرونت يحدّث هيدر x-platform للاسم الجديد',
  })
  async updatePlatformSubdomain(@Args('subdomain') subdomain: string, @CurrentPlatform() current: PlatformDocument) {
    const platform = await this.updatePlatformSubdomainService.execute(String(current._id), subdomain);
    return { success: true, message: 'تم تغيير الاسم', platform };
  }
}
