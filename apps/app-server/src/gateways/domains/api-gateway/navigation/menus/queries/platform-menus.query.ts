import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import {
  EnsureDefaultMenusService,
  FindPlatformMenuService,
  FindPlatformMenusService,
} from 'src/domains/navigation/menus/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiMenuResponse, ApiMenusResponse } from '../models/menu.model';
import { toApiMenu } from '../models/menu.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformMenusQuery {
  constructor(
    private readonly ensureDefaultMenusService: EnsureDefaultMenusService,
    private readonly findPlatformMenusService: FindPlatformMenusService,
    private readonly findPlatformMenuService: FindPlatformMenuService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiMenusResponse, { name: 'platformMenus', description: 'أول فتح بيكتب القوائم الافتراضية' })
  async platformMenus(@CurrentPlatform() platform: PlatformDocument): Promise<ApiMenusResponse> {
    await this.ensureDefaultMenusService.execute(String(platform._id));
    const menus = await this.findPlatformMenusService.execute(String(platform._id));
    return { success: true, message: 'تم جلب القوائم', menus: menus.map(toApiMenu) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiMenuResponse, { name: 'platformMenu' })
  async platformMenu(
    @Args('menu', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiMenuResponse> {
    const menu = await this.findPlatformMenuService.execute(String(platform._id), id);
    return { success: true, message: 'تم جلب القائمة', menu: toApiMenu(menu) };
  }
}
