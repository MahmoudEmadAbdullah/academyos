import { Args, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { ApiPlatformResponse } from '../models/platform.model';

@Resolver()
export class ResolvePlatformQuery {
  constructor(private readonly resolvePlatformByHostService: ResolvePlatformByHostService) {}

  @Query(() => ApiPlatformResponse, { name: 'resolvePlatform', description: 'عام — من الـ host للمنصة النشطة' })
  async resolvePlatform(@Args('host') host: string) {
    const platform = await this.resolvePlatformByHostService.execute(host);
    return { success: true, message: 'تم جلب المنصة', platform, access: null };
  }
}
