import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CreatePlatformService } from 'src/domains/platforms/platforms/services';
import { ResolvePlatformActionsService } from 'src/domains/platforms/platform-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiCreatePlatformInput } from '../inputs/platform.inputs';
import { ApiPlatformResponse } from '../models/platform.model';

@Resolver()
export class CreatePlatformMutation {
  constructor(
    private readonly createPlatformService: CreatePlatformService,
    private readonly resolvePlatformActionsService: ResolvePlatformActionsService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiPlatformResponse, { name: 'createPlatform' })
  async createPlatform(@Args('input') input: ApiCreatePlatformInput, @CurrentUser('_id') userId: string) {
    const platform = await this.createPlatformService.execute(userId, input);
    const access = await this.resolvePlatformActionsService.execute(userId, String(platform._id));
    return { success: true, message: 'تم إنشاء المنصة', platform, access };
  }
}
