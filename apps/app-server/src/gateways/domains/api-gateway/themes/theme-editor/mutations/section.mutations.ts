import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import {
  AddSectionService,
  UpdateSectionService,
  ToggleSectionService,
  ReorderSectionsService,
  RemoveSectionService,
} from 'src/domains/themes/theme-editor/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import {
  ApiAddSectionInput,
  ApiUpdateSectionInput,
  ApiToggleSectionInput,
  ApiReorderSectionsInput,
  ApiRemoveSectionInput,
} from '../inputs/editor.inputs';
import { ApiThemePageResponse } from '../models/editor.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AddSectionMutation {
  constructor(private readonly service: AddSectionService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'addSection' })
  async addSection(
    @Args('input') input: ApiAddSectionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input);
    return { success: true, message: 'تمت إضافة القسم', page: page as never };
  }
}

@Resolver()
export class UpdateSectionMutation {
  constructor(private readonly service: UpdateSectionService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'updateSection' })
  async updateSection(
    @Args('input') input: ApiUpdateSectionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section, input.settings);
    return { success: true, message: 'تم تعديل القسم', page: page as never };
  }
}

@Resolver()
export class ToggleSectionMutation {
  constructor(private readonly service: ToggleSectionService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'toggleSection' })
  async toggleSection(
    @Args('input') input: ApiToggleSectionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section, input.visible);
    return { success: true, message: input.visible ? 'تم إظهار القسم' : 'تم إخفاء القسم', page: page as never };
  }
}

@Resolver()
export class ReorderSectionsMutation {
  constructor(private readonly service: ReorderSectionsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'reorderSections' })
  async reorderSections(
    @Args('input') input: ApiReorderSectionsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.sections);
    return { success: true, message: 'تم ترتيب الأقسام', page: page as never };
  }
}

@Resolver()
export class RemoveSectionMutation {
  constructor(private readonly service: RemoveSectionService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'removeSection' })
  async removeSection(
    @Args('input') input: ApiRemoveSectionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input.section);
    return { success: true, message: 'تم حذف القسم', page: page as never };
  }
}
