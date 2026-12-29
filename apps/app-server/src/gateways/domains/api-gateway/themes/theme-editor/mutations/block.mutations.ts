import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import {
  AddBlockService,
  UpdateBlockService,
  RemoveBlockService,
  ReorderBlocksService,
} from 'src/domains/themes/theme-editor/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import {
  ApiAddBlockInput,
  ApiUpdateBlockInput,
  ApiRemoveBlockInput,
  ApiReorderBlocksInput,
} from '../inputs/editor.inputs';
import { ApiThemePageResponse } from '../models/editor.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AddBlockMutation {
  constructor(private readonly service: AddBlockService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'addBlock' })
  async addBlock(
    @Args('input') input: ApiAddBlockInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section, input);
    return { success: true, message: 'تمت إضافة البلوك', page: page as never };
  }
}

@Resolver()
export class UpdateBlockMutation {
  constructor(private readonly service: UpdateBlockService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'updateBlock' })
  async updateBlock(
    @Args('input') input: ApiUpdateBlockInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(
      String(platform._id),
      input.page,
      input.section,
      input.block,
      input.settings,
    );
    return { success: true, message: 'تم تعديل البلوك', page: page as never };
  }
}

@Resolver()
export class RemoveBlockMutation {
  constructor(private readonly service: RemoveBlockService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'removeBlock' })
  async removeBlock(
    @Args('input') input: ApiRemoveBlockInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section, input.block);
    return { success: true, message: 'تم حذف البلوك', page: page as never };
  }
}

@Resolver()
export class ReorderBlocksMutation {
  constructor(private readonly service: ReorderBlocksService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'reorderBlocks' })
  async reorderBlocks(
    @Args('input') input: ApiReorderBlocksInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section, input.blocks);
    return { success: true, message: 'تم ترتيب البلوكات', page: page as never };
  }
}
