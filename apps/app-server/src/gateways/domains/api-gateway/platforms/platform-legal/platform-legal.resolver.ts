import { BadRequestException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindDefaultPlatformLanguageService } from 'src/domains/platforms/platform-languages/services';
import { platformLegalTemplate } from 'src/domains/platforms/platform-legal/platform-legal.template';
import { PlatformLegalPageDocument } from 'src/domains/platforms/platform-legal/schemas/platform-legal-page.schema';
import { FindPlatformLegalPagesService, SavePlatformLegalPageService } from 'src/domains/platforms/platform-legal/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  ApiPlatformLegalPage,
  ApiPlatformLegalPageResponse,
  ApiPlatformLegalPagesResponse,
  ApiPlatformLegalTemplateResponse,
  ApiSavePlatformLegalPageInput,
  ApiStoreLegalPage,
  ApiStoreLegalPageResponse,
} from './platform-legal.models';
import { PLATFORM_LEGAL_KEYS, PLATFORM_LEGAL_PATHS, PlatformLegalKey } from '@academyos/constants';
import { PlatformAction, TranslationResourceType } from '@academyos/enums';

function legalKey(key: string): PlatformLegalKey {
  if (!(PLATFORM_LEGAL_KEYS as readonly string[]).includes(key)) throw new BadRequestException('صفحة غير معروفة');
  return key as PlatformLegalKey;
}

function toApiPage(page: PlatformLegalPageDocument): ApiPlatformLegalPage {
  const editor = page.updatedBy as unknown as { _id: unknown; name?: string } | null;
  return {
    key: page.key,
    published: page.published,
    title: page.title,
    headline: page.headline,
    lead: page.lead ?? '',
    sections: page.sections.map((section) => ({ id: section.id, title: section.title, body: section.body })),
    contentUpdatedAt: page.contentUpdatedAt,
    updatedBy: editor?.name ? { _id: String(editor._id), name: editor.name } : null,
  };
}

@Resolver()
export class PlatformLegalResolver {
  constructor(
    private readonly findPlatformLegalPagesService: FindPlatformLegalPagesService,
    private readonly savePlatformLegalPageService: SavePlatformLegalPageService,
    private readonly findDefaultPlatformLanguageService: FindDefaultPlatformLanguageService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly applyTranslationsService: ApplyTranslationsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LEGAL_READ)
  @Query(() => ApiPlatformLegalPagesResponse, { name: 'platformLegalPages', description: 'سياسة الخصوصية والشروط — المكتوبة والناقصة' })
  async platformLegalPages(@CurrentPlatform() platform: PlatformDocument): Promise<ApiPlatformLegalPagesResponse> {
    const platformId = String(platform._id);
    const [rows, language] = await Promise.all([this.findPlatformLegalPagesService.all(platformId), this.findDefaultPlatformLanguageService.execute(platformId)]);
    return {
      success: true,
      message: 'تم جلب الصفحات',
      locale: language.locale,
      pages: rows.map((row) => ({ key: row.key, href: PLATFORM_LEGAL_PATHS[row.key], page: row.page ? toApiPage(row.page) : null })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LEGAL_READ)
  @Query(() => ApiPlatformLegalTemplateResponse, { name: 'platformLegalTemplate', description: 'نصّ بداية بلغة المنصّة وباسمها — مابيتحفظش' })
  async platformLegalTemplate(@Args('key') key: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiPlatformLegalTemplateResponse> {
    const language = await this.findDefaultPlatformLanguageService.execute(String(platform._id));
    return { success: true, message: 'تم جلب النموذج', ...platformLegalTemplate(legalKey(key), language.locale, platform.name) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LEGAL_WRITE)
  @Mutation(() => ApiPlatformLegalPageResponse, { name: 'savePlatformLegalPage', description: 'حفظ نصّ صفحة قانونية كاملة — مابيغيّرش النشر' })
  async savePlatformLegalPage(
    @Args('input') input: ApiSavePlatformLegalPageInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiPlatformLegalPageResponse> {
    const page = await this.savePlatformLegalPageService.execute(String(platform._id), String(user._id), { ...input, key: legalKey(input.key) });
    if (page.published) await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ الصفحة', page: toApiPage(page) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_LEGAL_WRITE)
  @Mutation(() => ApiPlatformLegalPageResponse, { name: 'setPlatformLegalPagePublished', description: 'نشر صفحة قانونية في الموقع أو إخفاؤها' })
  async setPlatformLegalPagePublished(
    @Args('key') key: string,
    @Args('published', { type: () => Boolean }) published: boolean,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformLegalPageResponse> {
    const page = await this.savePlatformLegalPageService.setPublished(String(platform._id), legalKey(key), published);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: published ? 'تم نشر الصفحة' : 'تم إخفاء الصفحة', page: toApiPage(page) };
  }

  @Query(() => ApiStoreLegalPageResponse, { name: 'storeLegalPage', description: 'عام — صفحة قانونية منشورة للمنصّة' })
  async storeLegalPage(
    @Args('host') host: string,
    @Args('key') key: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreLegalPageResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const row = (PLATFORM_LEGAL_KEYS as readonly string[]).includes(key) ? await this.findPlatformLegalPagesService.published(platformId, key as PlatformLegalKey) : null;
    if (!row) return { success: true, message: 'الصفحة غير منشورة', page: null };

    const page: ApiStoreLegalPage = {
      key: row.key,
      title: row.title,
      headline: row.headline,
      lead: row.lead ?? '',
      sections: row.sections.map((section) => ({ id: section.id, title: section.title, body: section.body })),
      updatedAt: row.contentUpdatedAt,
    };
    const resource = translationKey(TranslationResourceType.LEGAL_PAGE, row.key);
    await this.applyTranslationsService.execute(platformId, locale, [
      { key: resource, target: page, paths: ['title', 'headline', 'lead'] },
      {
        key: resource,
        target: { sections: Object.fromEntries(page.sections.map((section) => [section.id, section])) },
        paths: page.sections.flatMap((section) => [`sections.${section.id}.title`, `sections.${section.id}.body`]),
      },
    ]);
    return { success: true, message: 'تم جلب الصفحة', page };
  }
}
