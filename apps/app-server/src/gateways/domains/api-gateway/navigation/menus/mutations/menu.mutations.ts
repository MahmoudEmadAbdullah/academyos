import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DeleteMenuService, SaveMenuService } from 'src/domains/navigation/menus/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiSaveMenuInput } from '../inputs/menu.inputs';
import { ApiMenuResponse } from '../models/menu.model';
import { toApiMenu } from '../models/menu.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class MenuMutations {
  constructor(
    private readonly saveMenuService: SaveMenuService,
    private readonly deleteMenuService: DeleteMenuService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiMenuResponse, { name: 'saveMenu', description: 'إنشاء قائمة أو حفظها كلها' })
  async saveMenu(
    @Args('input') input: ApiSaveMenuInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiMenuResponse> {
    const menu = await this.saveMenuService.execute(String(platform._id), input.menu ?? null, input);
    return { success: true, message: input.menu ? 'تم حفظ القائمة' : 'تم إنشاء القائمة', menu: toApiMenu(menu) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiMenuResponse, { name: 'deleteMenu', description: 'الهيدر اللي بيستعملها بيفضل من غير روابط' })
  async deleteMenu(
    @Args('menu', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiMenuResponse> {
    const menu = await this.deleteMenuService.execute(String(platform._id), id);
    return { success: true, message: 'تم حذف القائمة', menu: toApiMenu(menu) };
  }
}
