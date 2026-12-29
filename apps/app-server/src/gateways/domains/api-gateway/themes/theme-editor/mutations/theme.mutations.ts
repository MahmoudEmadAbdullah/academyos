import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import {
  UpdatePageMetaService,
  UpdateThemeSettingsService,
  PublishThemeChangesService,
  DiscardThemeChangesService,
  ResetThemeToDefaultsService,
} from 'src/domains/themes/theme-editor/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiUpdatePageMetaInput, ApiUpdateThemeSettingsInput } from '../inputs/editor.inputs';
import {
  ApiThemePageResponse,
  ApiThemeSettingsResponse,
  ApiPublishThemeResponse,
  ApiDiscardThemeResponse,
} from '../models/editor.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class UpdatePageMetaMutation {
  constructor(private readonly service: UpdatePageMetaService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemePageResponse, { name: 'updatePageMeta', description: 'العنوان وبيانات SEO' })
  async updatePageMeta(
    @Args('input') input: ApiUpdatePageMetaInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemePageResponse> {
    const page = await this.service.execute(String(platform._id), input.page, input);
    return { success: true, message: 'تم تعديل بيانات الصفحة', page: page as never };
  }
}

@Resolver()
export class UpdateThemeSettingsMutation {
  constructor(private readonly service: UpdateThemeSettingsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemeSettingsResponse, {
    name: 'updateThemeSettings',
    description: 'الألوان والخطوط — بتروح للمسوّدة',
  })
  async updateThemeSettings(
    @Args('input') input: ApiUpdateThemeSettingsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemeSettingsResponse> {
    const platformTheme = await this.service.execute(String(platform._id), input);
    return { success: true, message: 'تم حفظ التعديلات في المسوّدة', platformTheme: platformTheme as never };
  }
}

@Resolver()
export class ResetThemeMutation {
  constructor(private readonly service: ResetThemeToDefaultsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemeSettingsResponse, {
    name: 'resetThemeSettings',
    description: 'يرجّع الألوان والإعدادات لقيم القالب — الصفحات ما تتأثرش',
  })
  async resetThemeSettings(@CurrentPlatform() platform: PlatformDocument): Promise<ApiThemeSettingsResponse> {
    const platformTheme = await this.service.execute(String(platform._id));
    return { success: true, message: 'تم الرجوع لإعدادات القالب', platformTheme: platformTheme as never };
  }
}

@Resolver()
export class PublishThemeMutation {
  constructor(private readonly service: PublishThemeChangesService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiPublishThemeResponse, {
    name: 'publishTheme',
    description: 'المسوّدة تحل محل المنشور — الزائر بيشوفها فورًا',
  })
  async publishTheme(@CurrentPlatform() platform: PlatformDocument): Promise<ApiPublishThemeResponse> {
    const result = await this.service.execute(String(platform._id));
    return { success: true, message: 'تم نشر التغييرات', ...result };
  }
}

@Resolver()
export class DiscardThemeMutation {
  constructor(private readonly service: DiscardThemeChangesService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiDiscardThemeResponse, {
    name: 'discardThemeChanges',
    description: 'بيرمي المسوّدة — المنشور ما يتأثرش',
  })
  async discardThemeChanges(@CurrentPlatform() platform: PlatformDocument): Promise<ApiDiscardThemeResponse> {
    const result = await this.service.execute(String(platform._id));
    return { success: true, message: 'تم التراجع عن التغييرات', ...result };
  }
}
