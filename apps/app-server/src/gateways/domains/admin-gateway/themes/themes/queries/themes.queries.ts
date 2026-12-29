import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import {
  FindAllThemesService,
  FindThemeByIdService,
  FindThemeVersionsService,
  FindThemeVersionByIdService,
} from 'src/domains/themes/themes/services';
import { CountPlatformsOnVersionService } from 'src/domains/themes/platform-themes/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import {
  AdminThemeResponse,
  AdminThemesResponse,
  AdminThemeVersionResponse,
  AdminThemeVersionsResponse,
} from '../models/theme.model';

import { ConfigService } from '@nestjs/config';
import { toAdminTheme } from '../theme-fields';
import { AdminScope, ThemeStatus } from '@academyos/enums';

@Resolver()
export class ThemesQuery {
  private readonly storefrontOrigin: string;

  constructor(
    config: ConfigService,
    private readonly service: FindAllThemesService,
    private readonly countService: CountPlatformsOnVersionService,
  ) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Query(() => AdminThemesResponse, { name: 'themes', description: 'كل القوالب — بما فيها المسوّدات' })
  async themes(
    @Args('status', { type: () => ThemeStatus, nullable: true }) status?: ThemeStatus,
  ): Promise<AdminThemesResponse> {
    const themes = await this.service.execute(status);

    const withUsage = await Promise.all(
      themes.map(async (theme) => await toAdminTheme(theme, this.storefrontOrigin, { platformsUsing: await this.countService.byTheme(String(theme._id)) })),
    );
    return { success: true, message: 'تم جلب القوالب', themes: withUsage as never };
  }
}

@Resolver()
export class ThemeQuery {
  private readonly storefrontOrigin: string;

  constructor(
    config: ConfigService,
    private readonly service: FindThemeByIdService,
    private readonly countService: CountPlatformsOnVersionService,
  ) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Query(() => AdminThemeResponse, { name: 'theme' })
  async theme(@Args('id', { type: () => ID }) id: string): Promise<AdminThemeResponse> {
    const theme = await this.service.execute(id);
    const platformsUsing = await this.countService.byTheme(String(theme._id));
    return { success: true, message: 'تم جلب القالب', theme: await toAdminTheme(theme, this.storefrontOrigin, { platformsUsing }) as never };
  }
}

@Resolver()
export class ThemeVersionsQuery {
  constructor(
    private readonly service: FindThemeVersionsService,
    private readonly countService: CountPlatformsOnVersionService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Query(() => AdminThemeVersionsResponse, {
    name: 'themeVersions',
    description: 'نسخ القالب — الأحدث الأول، ومعاها عدد المنصات على كل نسخة',
  })
  async themeVersions(
    @Args('theme', { type: () => ID }) theme: string,
  ): Promise<AdminThemeVersionsResponse> {
    const versions = await this.service.execute(theme);

    const withUsage = await Promise.all(
      versions.map(async (version) => ({
        ...version.toObject(),
        platformsUsing: await this.countService.byVersion(String(version._id)),
      })),
    );

    return { success: true, message: 'تم جلب النسخ', versions: withUsage as never };
  }
}

@Resolver()
export class ThemeVersionQuery {
  constructor(
    private readonly service: FindThemeVersionByIdService,
    private readonly countService: CountPlatformsOnVersionService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Query(() => AdminThemeVersionResponse, { name: 'themeVersion' })
  async themeVersion(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AdminThemeVersionResponse> {
    const version = await this.service.execute(id);
    const platformsUsing = await this.countService.byVersion(String(version._id));

    return {
      success: true,
      message: 'تم جلب النسخة',
      version: { ...version.toObject(), platformsUsing } as never,
    };
  }
}
