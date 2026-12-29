import { centerFeatureOn } from 'src/shared/utils/center-features.util';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DEFAULT_GROUPS_ORDER, DEFAULT_PLATFORM_LOCALE, GROUP_SLUG_PREFIX, TEMPLATE_LOCKED_WIDGETS, MAIN_GROUP_KEY, isSupportedLocale } from 'src/shared/constants';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { FindPlatformLanguagesService } from 'src/domains/platforms/platform-languages/services';
import { PlatformLanguageDocument } from 'src/domains/platforms/platform-languages/schemas/platform-language.schema';
import { FindActivePlatformThemeService } from '../../platform-themes/services';
import { FindPlatformThemePagesService } from '../../theme-pages/services';
import { FindThemeVersionByIdService } from '../../themes/services';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import {
  PlatformTheme,
  PlatformThemeDocument,
} from '../../platform-themes/schemas/platform-theme.schema';
import { ThemePageDocument } from '../../theme-pages/schemas/theme-page.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { RenderedGroup, RenderedPage, RenderedSection } from '../dto/rendered-page.dto';
import { ResolveMediaUrlsService } from './resolve-media-urls.service';
import { PreviewTokenService } from './preview-token.service';
import { ResolveWidgetDataService } from './resolve-widget-data.service';
import { TranslateRenderedPageService } from './translate-rendered-page.service';
import { FindPlatformLegalPagesService } from 'src/domains/platforms/platform-legal/services';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { BillablePlatform, PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { PLATFORM_LEGAL_PATHS } from '@academyos/constants';
import {
  CenterFeature as CenterFeatureKey,
  ThemePageKind,
  ThemePageState,
  TranslationResourceType,
} from '@academyos/enums';

const draftOf = (drafts: ThemePageDocument[], key: string): ThemePageDocument | null =>
  drafts.find((item) => item.key === key.toLowerCase()) ?? null;

@Injectable()
export class RenderPageService {
  constructor(
    @InjectModel(PlatformTheme.name)
    private readonly platformThemeModel: Model<PlatformThemeDocument>,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findActivePlatformThemeService: FindActivePlatformThemeService,
    private readonly previewTokenService: PreviewTokenService,
    private readonly findPlatformLanguagesService: FindPlatformLanguagesService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly findPlatformThemePagesService: FindPlatformThemePagesService,
    private readonly resolveWidgetDataService: ResolveWidgetDataService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly translateRenderedPageService: TranslateRenderedPageService,
    private readonly findPlatformLegalPagesService: FindPlatformLegalPagesService,
    private readonly applyTranslationsService: ApplyTranslationsService,
  ) {}

  async execute(host: string, path: string, preview?: string | null, locale?: string | null): Promise<RenderedPage> {
    const { platform, platformTheme } = await this.resolveTarget(host, preview);
    const slug = this.normalizePath(path);

    return this.toRenderedPage(platform, platformTheme, !!preview, locale, ({ published, drafts }) => {
      const page = published.find((item) => item.slug === slug && item.kind !== ThemePageKind.GROUP);
      return page ? (draftOf(drafts, page.key) ?? page) : null;
    });
  }

  async executeTemplate(host: string, key: string, preview?: string | null, locale?: string | null): Promise<RenderedPage> {
    const widget = TEMPLATE_LOCKED_WIDGETS[key];
    if (!widget) throw new NotFoundException('الصفحة غير موجودة');

    const { platform, platformTheme } = await this.resolveTarget(host, preview);
    return this.toRenderedPage(
      platform,
      platformTheme,
      !!preview,
      locale,
      ({ published, drafts, version }) => draftOf(drafts, key) ?? published.find((item) => item.key === key) ?? this.fallbackTemplate(version, key, widget),
    );
  }

  private async resolveTarget(host: string, preview?: string | null): Promise<{ platform: PlatformDocument; platformTheme: PlatformThemeDocument }> {
    if (!preview) {
      const platform = await this.resolvePlatformByHostService.execute(host);
      const platformTheme = await this.findActivePlatformThemeService.execute(platform._id as never);
      if (!platformTheme) throw new NotFoundException('المنصة ليس لها قالب مفعّل');
      return { platform, platformTheme };
    }

    const allowed = this.previewTokenService.verify(preview);
    const [platform, platformTheme] = await Promise.all([
      this.resolvePlatformByHostService.execute(host, { allowSuspended: true }),
      allowed.platformTheme
        ? this.findPlatformThemeById(allowed.platform, allowed.platformTheme)
        : this.findActivePlatformThemeService.execute(allowed.platform),
    ]);
    if (allowed.platform !== String(platform._id)) {
      throw new ForbiddenException('رابط المعاينة لا يخص هذه المنصة');
    }
    if (!platformTheme) throw new NotFoundException('المنصة ليس لها قالب مفعّل');
    return { platform, platformTheme };
  }

  private fallbackTemplate(version: ThemeVersionDocument, key: string, widget: string): ThemePageDocument {
    const definition = version.pages.find((page) => page.key === key);
    const sections = ((definition?.sections ?? [{ widget, settings: {}, blocks: [] }]) as Record<string, unknown>[]).map((section, index) => ({
      id: `sec_${key}_${index}`,
      widget: String(section.widget),
      visible: section.visible !== false,
      settings: (section.settings as Record<string, unknown>) ?? {},
      blocks: ((section.blocks as Record<string, unknown>[] | undefined) ?? []).map((block, blockIndex) => ({
        id: `blk_${key}_${index}_${blockIndex}`,
        type: String(block.type),
        settings: (block.settings as Record<string, unknown>) ?? {},
      })),
    }));
    return {
      key,
      title: definition?.title ?? key,
      slug: definition?.slug ?? `${GROUP_SLUG_PREFIX}${key}`,
      kind: ThemePageKind.TEMPLATE,
      sections,
      seo: {},
    } as unknown as ThemePageDocument;
  }

  private findPlatformThemeById(platformId: string, platformThemeId: string) {
    return this.platformThemeModel.findOne({
      _id: new Types.ObjectId(platformThemeId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });
  }

  private normalizePath(path: string): string {
    const clean = (path ?? '/').trim().toLowerCase();
    if (!clean || clean === '/') return '/';
    return `/${clean.replace(/^\/+|\/+$/g, '')}`;
  }

  private async toRenderedPage(
    platform: PlatformDocument,
    platformTheme: PlatformThemeDocument,
    preview: boolean,
    requested: string | null | undefined,
    pick: (pages: { published: ThemePageDocument[]; drafts: ThemePageDocument[]; version: ThemeVersionDocument }) => ThemePageDocument | null,
  ): Promise<RenderedPage> {
    const themeId = platformTheme._id as never;

    const [version, publishedPages, drafts, languages, branded, legal, catalogSize] = await Promise.all([
      this.findThemeVersionByIdService.execute(String(platformTheme.themeVersion)),
      this.findPlatformThemePagesService.execute(themeId, ThemePageState.PUBLISHED),
      preview ? this.findPlatformThemePagesService.execute(themeId, ThemePageState.DRAFT) : Promise.resolve([] as ThemePageDocument[]),
      this.findPlatformLanguagesService.execute(String(platform._id)).catch(() => [] as PlatformLanguageDocument[]),
      this.platformEntitlementsService
        .hasFeature(platform as unknown as BillablePlatform, 'remove_branding')
        .then((removed) => !removed),
      this.findPlatformLegalPagesService.links(String(platform._id)).catch(() => []),
      this.resolveWidgetDataService.catalogSize(platform).catch(() => 0),
    ]);
    const page = pick({ published: publishedPages, drafts, version });
    if (!page) throw new NotFoundException('الصفحة غير موجودة');
    const language = this.resolveLanguage(languages, requested, preview);

    const groupsOrder = version.groupsOrder?.length ? version.groupsOrder : DEFAULT_GROUPS_ORDER;
    const groupPages = groupsOrder
      .filter((key) => key !== MAIN_GROUP_KEY)
      .map((key) => draftOf(drafts, key) ?? publishedPages.find((item) => item.key === key && item.kind === ThemePageKind.GROUP) ?? null)
      .filter((item): item is ThemePageDocument => Boolean(item));

    const sections = this.toSections(page);
    const groups: RenderedGroup[] = groupPages.map((group) => ({
      key: group.key,
      title: group.title,
      sections: this.toSections(group),
    }));

    const pageSlugs = new Map(
      publishedPages.filter((item) => item.kind !== ThemePageKind.GROUP && item.kind !== ThemePageKind.TEMPLATE).map((item) => [item.key, item.slug]),
    );
    await this.resolveWidgetDataService.execute(
      platform,
      version,
      [...sections, ...groups.flatMap((group) => group.sections)],
      pageSlugs,
    );

    const seo = (page.seo ?? {}) as Record<string, string | undefined>;
    const body = {
      key: page.key,
      title: page.title,
      slug: page.slug,
      sections,
      seo: { title: seo.title ?? null, description: seo.description ?? null, image: seo.image ?? null },
    };

    await this.translateRenderedPageService.execute({
      platformId: String(platform._id),
      locale: language.locale,
      defaultLocale: language.defaultLocale,
      version,
      pageKey: translationKey(TranslationResourceType.PAGE, `${String(platformTheme._id)}:${page.key}`),
      page: body,
      sections: [...sections, ...groups.flatMap((group) => group.sections)],
    });

    const legalPages = legal.map((link) => ({ ...link, href: PLATFORM_LEGAL_PATHS[link.key] }));
    await this.applyTranslationsService.execute(
      String(platform._id),
      language.locale === language.defaultLocale ? null : language.locale,
      legalPages.map((link) => ({ key: translationKey(TranslationResourceType.LEGAL_PAGE, link.key), target: link, paths: ['title'] })),
    );

    const resolved = await this.resolveMediaUrlsService.execute({ sections, groups });

    return {
      platform: {
        scid: platform.scid,
        name: platform.name,
        subdomain: platform.subdomain,
        logoUrl: (platform.logo as unknown as { fileUrl?: string } | null)?.fileUrl ?? null,
        locale: language.locale,
        defaultLocale: language.defaultLocale,
        locales: language.locales,
        direction: language.locale === 'en' ? 'ltr' : 'rtl',
        branded,
        catalogSize,
        legalPages,
        guardians: centerFeatureOn(platform as { disabledFeatures?: string[] }, CenterFeatureKey.GUARDIANS),
      },
      theme: {
        layoutKey: platformTheme.layoutKey,
        layoutVersion: platformTheme.layoutVersion,
        designTokens:
          (preview ? platformTheme.draftDesignTokens : null) ?? platformTheme.designTokens ?? {},
      },
      page: { ...body, sections: resolved.sections },
      groups: resolved.groups,
      groupsOrder,
    };
  }

  private resolveLanguage(rows: PlatformLanguageDocument[], requested: string | null | undefined, preview: boolean) {
    const defaultLocale = rows.find((row) => row.isDefault)?.locale ?? DEFAULT_PLATFORM_LOCALE;
    const usable = rows.filter((row) => row.isDefault || row.published || preview).map((row) => row.locale);
    const allowed = [defaultLocale, ...usable.filter((code) => code !== defaultLocale && isSupportedLocale(code))];
    const locale = isSupportedLocale(requested) && allowed.includes(requested) ? requested : defaultLocale;
    const visible = [defaultLocale, ...rows.filter((row) => !row.isDefault && row.published).map((row) => row.locale)];
    return { locale, defaultLocale, locales: [...new Set(visible.filter(isSupportedLocale))] };
  }

  private toSections(page: ThemePageDocument): RenderedSection[] {
    return page.sections
      .filter((section) => section.visible)
      .map(
        (section): RenderedSection => ({
          id: section.id,
          widget: section.widget,
          visible: true,
          settings: { ...(section.settings ?? {}) },
          blocks: (section.blocks ?? []).map((block) => ({
            id: block.id,
            type: block.type,
            settings: { ...(block.settings ?? {}) },
          })),
        }),
      );
  }
}
