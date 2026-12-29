import { BadRequestException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { CreateUploadUrlService, DeleteStoredFilesService, VerifyUploadedObjectService } from 'src/domains/cdn/storage/services';
import { FindAllPlatformsService } from 'src/domains/platforms/admin-platforms/services';
import { FindPlatformBySubdomainService } from 'src/domains/platforms/platforms/services';
import { PreviewThemeVersionService, SetThemeCoverService, SetThemeHiddenService } from 'src/domains/themes/admin-themes/services';
import { PreviewTokenService } from 'src/domains/themes/render/services';
import { FindThemeByIdService } from 'src/domains/themes/themes/services';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminSetThemeCoverInput, AdminSetThemeHiddenInput, AdminThemeCoverUploadInput } from '../inputs/theme.inputs';
import { AdminThemeCoverUploadResponse, AdminThemePreviewLinkResponse, AdminThemeResponse } from '../models/theme.model';
import { toAdminTheme } from '../theme-fields';
import { AdminScope, UploadPurpose } from '@academyos/enums';

const PREVIEW_TTL_SEC = 30 * 60;

@Resolver()
export class ThemeAdminMutations {
  private readonly storefrontOrigin: string;
  private readonly urlTemplate: string;

  constructor(
    config: ConfigService,
    private readonly findThemeByIdService: FindThemeByIdService,
    private readonly createUploadUrlService: CreateUploadUrlService,
    private readonly verifyUploadedObjectService: VerifyUploadedObjectService,
    private readonly deleteStoredFilesService: DeleteStoredFilesService,
    private readonly setThemeCoverService: SetThemeCoverService,
    private readonly setThemeHiddenService: SetThemeHiddenService,
    private readonly previewThemeVersionService: PreviewThemeVersionService,
    private readonly previewTokenService: PreviewTokenService,
    private readonly findPlatformBySubdomainService: FindPlatformBySubdomainService,
    private readonly findAllPlatformsService: FindAllPlatformsService,
  ) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
    const mainDomain = config.get<string>('mainPlatformDomain') ?? 'academyos.example';
    this.urlTemplate = config.get<string>('platformUrlTemplate') || `https://{subdomain}.${mainDomain}`;
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeCoverUploadResponse, {
    name: 'createThemeCoverUpload',
    description: 'رابط موقّع لرفع غلاف القالب — بعده setThemeCover بالمفتاح',
  })
  async createThemeCoverUpload(@Args('input') input: AdminThemeCoverUploadInput): Promise<AdminThemeCoverUploadResponse> {
    const theme = await this.findThemeByIdService.execute(input.theme);
    const upload = await this.createUploadUrlService.execute({
      purpose: UploadPurpose.THEME_COVER,
      scope: { owner: String(theme._id) },
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });
    return { success: true, message: 'ارفع الصورة على الرابط ثم أكّد', uploadUrl: upload.uploadUrl, key: upload.key, expiresInSec: upload.expiresInSec };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, {
    name: 'setThemeCover',
    description: 'بيثبّت الغلاف المرفوع على القالب (locale: ar | en)، أو بيشيله (key: null) — العربي بيرجع للصورة الثابتة والإنجليزي للعربي',
  })
  async setThemeCover(@Args('input') input: AdminSetThemeCoverInput): Promise<AdminThemeResponse> {
    const key = input.key ?? null;
    if (key) {
      if (!input.mimetype || !input.sizeInBytes) throw new BadRequestException('نوع الملف وحجمه مطلوبان لتأكيد الرفع');
      await this.verifyUploadedObjectService.execute({ key, mimetype: input.mimetype, sizeInBytes: input.sizeInBytes });
    }

    const { theme, previous } = await this.setThemeCoverService.execute(input.theme, key, input.locale ?? 'ar');
    if (previous) void this.deleteStoredFilesService.execute([previous]).catch(() => undefined);

    return { success: true, message: key ? 'تم تحديث غلاف القالب' : 'تمت إزالة الغلاف', theme: await toAdminTheme(theme, this.storefrontOrigin) as never };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => AdminThemeResponse, {
    name: 'setThemeHidden',
    description: 'إخفاء مؤقّت من معرض المنصّات أو إرجاعه — المنصّات المثبّتة لا تتأثّر',
  })
  async setThemeHidden(@Args('input') input: AdminSetThemeHiddenInput): Promise<AdminThemeResponse> {
    const theme = await this.setThemeHiddenService.execute(input.theme, input.hidden);
    return {
      success: true,
      message: input.hidden ? 'تم إخفاء القالب من المعرض' : 'عاد القالب إلى المعرض',
      theme: await toAdminTheme(theme, this.storefrontOrigin) as never,
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Mutation(() => AdminThemePreviewLinkResponse, {
    name: 'previewThemeVersion',
    description: 'رابط معاينة لنسخة قالب (مسوّدة أو منشورة) على منصّة المعاينة — قبل قرار النشر',
  })
  async previewThemeVersion(
    @Args('version', { type: () => ID }) versionId: string,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminThemePreviewLinkResponse> {
    const platform = await this.previewPlatform(adminId);
    const copy = await this.previewThemeVersionService.execute({ version: versionId, platform: String(platform._id) });

    const token = this.previewTokenService.issue(String(platform._id), String(copy._id));
    const origin = this.urlTemplate.replace('{subdomain}', platform.subdomain);

    return {
      success: true,
      message: 'رابط المعاينة صالح لمدة 30 دقيقة',
      url: `${origin}/?preview=${token}`,
      platform: platform.subdomain,
      expiresInSec: PREVIEW_TTL_SEC,
    };
  }

  private async previewPlatform(adminId: string): Promise<{ _id: unknown; subdomain: string }> {
    const sandbox = process.env.THEME_PREVIEW_SUBDOMAIN?.trim().toLowerCase();
    if (sandbox) {
      const platform = await this.findPlatformBySubdomainService.execute(sandbox);
      if (platform) return platform;
    }

    const owned = await this.findAllPlatformsService.execute({ owner: adminId, limit: 1, sort: 'createdAt' });
    const platform = (owned as { data?: { _id: unknown; subdomain: string }[] }).data?.[0];
    if (!platform) {
      throw new BadRequestException(
        'لا توجد منصّة للمعاينة — أنشئ منصّة بحسابك في لوحة المنصّات، أو اضبط THEME_PREVIEW_SUBDOMAIN على منصّة تجريبية.',
      );
    }
    return platform;
  }
}
