import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  ArchiveThemeService,
  CreateThemeService,
  CreateThemeVersionService,
  PublishThemeVersionService,
  SetDefaultThemeService,
  UpdateThemeService,
} from 'src/domains/themes/themes/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import {
  AdminCreateThemeInput,
  AdminCreateThemeVersionInput,
  AdminUpdateThemeInput,
} from '../inputs/theme.inputs';
import { AdminThemeResponse, AdminThemeVersionResponse } from '../models/theme.model';

import { toAdminTheme } from '../theme-fields';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CreateThemeMutation {
  constructor(private readonly service: CreateThemeService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, {
    name: 'createTheme',
    description: 'بينشئ هوية القالب — المحتوى بييجي في createThemeVersion',
  })
  async createTheme(@Args('input') input: AdminCreateThemeInput): Promise<AdminThemeResponse> {
    const theme = await this.service.execute(input);
    return { success: true, message: 'تم إنشاء القالب', theme: await toAdminTheme(theme) as never };
  }
}

@Resolver()
export class UpdateThemeMutation {
  constructor(private readonly service: UpdateThemeService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, { name: 'updateTheme' })
  async updateTheme(@Args('input') input: AdminUpdateThemeInput): Promise<AdminThemeResponse> {
    const theme = await this.service.execute(input);
    return { success: true, message: 'تم تحديث القالب', theme: await toAdminTheme(theme) as never };
  }
}

@Resolver()
export class CreateThemeVersionMutation {
  constructor(private readonly service: CreateThemeVersionService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeVersionResponse, {
    name: 'createThemeVersion',
    description: 'نسخة مسوّدة جديدة — المنصات ماتشوفهاش لحد ما تتنشر',
  })
  async createThemeVersion(
    @Args('input') input: AdminCreateThemeVersionInput,
  ): Promise<AdminThemeVersionResponse> {
    const version = await this.service.execute(input as never);
    return { success: true, message: 'تم إنشاء النسخة', version: version as never };
  }
}

@Resolver()
export class PublishThemeVersionMutation {
  constructor(private readonly service: PublishThemeVersionService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeVersionResponse, {
    name: 'publishThemeVersion',
    description: 'بينشر النسخة — بتبقى متاحة للتثبيت وماتتعدّلش تاني',
  })
  async publishThemeVersion(
    @Args('version', { type: () => ID }) versionId: string,
  ): Promise<AdminThemeVersionResponse> {
    const { version } = await this.service.execute(versionId);
    return { success: true, message: 'تم نشر النسخة', version: version as never };
  }
}

@Resolver()
export class SetDefaultThemeMutation {
  constructor(private readonly service: SetDefaultThemeService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, {
    name: 'setDefaultTheme',
    description: 'القالب اللي بيتفعّل لأي منصة جديدة',
  })
  async setDefaultTheme(
    @Args('theme', { type: () => ID }) themeId: string,
  ): Promise<AdminThemeResponse> {
    const theme = await this.service.execute(themeId);
    return { success: true, message: 'تم تعيين القالب الافتراضي', theme: await toAdminTheme(theme) as never };
  }
}

@Resolver()
export class ArchiveThemeMutation {
  constructor(private readonly service: ArchiveThemeService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, {
    name: 'archiveTheme',
    description: 'بيشيله من المعرض — المنصات المثبتاه ماتتأثرش',
  })
  async archiveTheme(
    @Args('theme', { type: () => ID }) themeId: string,
  ): Promise<AdminThemeResponse> {
    const theme = await this.service.execute(themeId);
    return { success: true, message: 'تم أرشفة القالب', theme: await toAdminTheme(theme) as never };
  }
}
