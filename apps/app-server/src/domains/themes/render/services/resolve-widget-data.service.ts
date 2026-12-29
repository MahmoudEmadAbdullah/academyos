import { Injectable } from '@nestjs/common';
import {
  FindCoursePricesService,
  FindStorePlansService,
  ResolvePlatformCurrencyService,
} from 'src/domains/commerce/offers/services';
import { FindStorePaymentMethodsService } from 'src/domains/commerce/payment-installations/services';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { FindPublishedCoursesByIdsService, FindPublishedCoursesService } from 'src/domains/courses/courses/services';
import { ResolveMenusService } from 'src/domains/navigation/menus/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import {
  RenderedBlock,
  RenderedCategoryCard,
  RenderedCategoryGroup,
  RenderedCourseCard,
  RenderedInstructorCard,
  RenderedPlanCard,
  RenderedSection,
} from '../dto/rendered-page.dto';
import { FindStoreInstructorsService } from 'src/domains/courses/instructors/services';
import { FindStoreCategoriesService } from 'src/domains/courses/categories/services';
import { StoreCategory } from 'src/domains/courses/categories/utils/category-present.util';
import { BLOG_PATHS, CHECKOUT_PAGE_PATH, blogSpaceOfPlatform } from 'src/shared/constants';
import { FindStoreBlogService } from 'src/domains/blog/blog/services';
import { offerPrice } from 'src/domains/commerce/offers/utils/offer-price.util';
import { FindStoreTimetableService } from 'src/domains/courses/schedule/services';
import { OfferScope } from '@academyos/enums';

interface FieldSchema {
  type?: string;
  max?: number;
}

type Schema = Record<string, FieldSchema>;

const LATEST_COURSES = 8;
const CATALOG_SIZE_CAP = 8;

interface Slot {
  target: RenderedSection | RenderedBlock;
  key: string;
  field: FieldSchema;
  value: unknown;
  schema?: Schema;
}

@Injectable()
export class ResolveWidgetDataService {
  constructor(
    private readonly resolveMenusService: ResolveMenusService,
    private readonly findPublishedCoursesByIdsService: FindPublishedCoursesByIdsService,
    private readonly findPublishedCoursesService: FindPublishedCoursesService,
    private readonly findCoursePricesService: FindCoursePricesService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly findStorePaymentMethodsService: FindStorePaymentMethodsService,
    private readonly findStorePlansService: FindStorePlansService,
    private readonly findStoreBlogService: FindStoreBlogService,
    private readonly findStoreInstructorsService: FindStoreInstructorsService,
    private readonly findStoreCategoriesService: FindStoreCategoriesService,
    private readonly findStoreTimetableService: FindStoreTimetableService,
  ) {}

  async execute(
    platform: PlatformDocument,
    version: ThemeVersionDocument,
    sections: RenderedSection[],
    pageSlugs: Map<string, string>,
  ): Promise<void> {
    const slots = this.collect(version, sections);
    if (!slots.length) return;

    const platformId = String(platform._id);
    const byType = (type: string) => slots.filter((slot) => slot.field.type === type);

    await Promise.all([
      this.menus(platformId, byType('menu'), pageSlugs),
      this.courses(platform, byType('courses')),
      this.payments(platform, byType('payment-methods')),
      this.plans(platform, [...byType('plans').filter((slot) => slot.value === true), ...byType('offers')]),
      this.blogPosts(platformId, byType('blog-posts')),
      this.instructors(platformId, byType('instructors')),
      this.categories(platformId, byType('categories')),
      this.timetable(platformId, byType('schedule')),
    ]);
  }

  private collect(version: ThemeVersionDocument, sections: RenderedSection[]): Slot[] {
    const widgets = new Map(version.widgetCatalog.map((widget) => [widget.key, widget]));
    const dynamic = new Set(['menu', 'courses', 'payment-methods', 'plans', 'offers', 'blog-posts', 'instructors', 'categories', 'schedule']);
    const slots: Slot[] = [];

    const scan = (target: RenderedSection | RenderedBlock, schema: Schema) => {
      for (const [key, field] of Object.entries(schema)) {
        if (dynamic.has(field.type ?? '')) slots.push({ target, key, field, value: target.settings[key], schema });
      }
    };

    for (const section of sections) {
      const widget = widgets.get(section.widget);
      if (!widget) continue;
      scan(section, (widget.settingsSchema ?? {}) as Schema);
      const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, { settingsSchema?: Schema }>;
      for (const block of section.blocks) scan(block, blockSchemas[block.type]?.settingsSchema ?? {});
    }
    return slots;
  }

  private set(slot: Slot, data: unknown): void {
    slot.target.resolved = { ...(slot.target.resolved ?? {}), [slot.key]: data };
  }

  private async menus(platformId: string, slots: Slot[], pageSlugs: Map<string, string>) {
    const handles = slots.map((slot) => slot.value).filter((value): value is string => typeof value === 'string');
    if (!handles.length) return;
    const menus = await this.resolveMenusService.execute(platformId, handles, { pageSlugs });
    for (const slot of slots) this.set(slot, typeof slot.value === 'string' ? (menus[slot.value] ?? null) : null);
  }

  private async courses(platform: PlatformDocument, slots: Slot[]) {
    if (!slots.length) return;
    const platformId = String(platform._id);
    const picked = (slot: Slot) => (Array.isArray(slot.value) ? (slot.value as string[]) : []);
    const categoryOf = (slot: Slot): string | null => {
      const key = Object.entries(slot.schema ?? {}).find(([, field]) => field.type === 'course-category')?.[0];
      const value = key ? slot.target.settings[key] : null;
      return typeof value === 'string' && value ? value : null;
    };

    const needsLatest = slots.some((slot) => !picked(slot).length && !categoryOf(slot));
    const scoped = [...new Set(slots.filter((slot) => !picked(slot).length).map(categoryOf).filter((id): id is string => Boolean(id)))];
    const [chosen, latest, byCategory] = await Promise.all([
      this.findPublishedCoursesByIdsService.execute(platformId, slots.flatMap(picked)),
      needsLatest || scoped.length ? this.findPublishedCoursesService.execute(platformId, LATEST_COURSES) : Promise.resolve([]),
      Promise.all(
        scoped.map(async (id) => {
          const scope = await this.findStoreCategoriesService.scopeById(platformId, id);
          return [id, scope.length ? await this.findPublishedCoursesService.execute(platformId, 24, { categories: scope }) : null] as const;
        }),
      ).then((rows) => new Map(rows)),
    ]);

    const all = [...chosen, ...latest, ...[...byCategory.values()].flatMap((rows) => rows ?? [])];
    const card = await this.cardBuilder(platform, all);
    const byId = new Map(all.map((course) => [String(course._id), course]));

    for (const slot of slots) {
      const ids = picked(slot);
      const max = slot.field.max ?? LATEST_COURSES;
      const category = categoryOf(slot);
      const pool = (category && byCategory.get(category)) || latest;
      const courses = ids.length
        ? ids.map((id) => byId.get(id)).filter((course): course is Record<string, any> => Boolean(course))
        : pool.slice(0, max);
      this.set(slot, courses.map(card));
    }
  }

  async courseCards(platform: PlatformDocument, ids: string[]): Promise<Map<string, RenderedCourseCard>> {
    if (!ids.length) return new Map();
    const courses = await this.findPublishedCoursesByIdsService.execute(String(platform._id), [...new Set(ids)]);
    const card = await this.cardBuilder(platform, courses);
    return new Map(courses.map((course) => [String(course._id), card(course as Record<string, any>)]));
  }

  async catalogSize(platform: PlatformDocument): Promise<number> {
    return (await this.findPublishedCoursesService.execute(String(platform._id), CATALOG_SIZE_CAP)).length;
  }

  private async cardBuilder(platform: PlatformDocument, all: Record<string, any>[]) {
    const platformId = String(platform._id);
    const [prices, currency, instructors, categories] = await Promise.all([
      this.findCoursePricesService.execute(platformId, [...new Set(all.map((course) => String(course._id)))]),
      this.resolvePlatformCurrencyService.execute(platform),
      this.findStoreInstructorsService.forCourses(platformId, all as { _id: unknown; instructors?: unknown[] }[]),
      this.findStoreCategoriesService.forCourses(platformId, all as { _id: unknown; categories?: unknown[] }[]),
    ]);

    return (course: Record<string, any>): RenderedCourseCard => {
      const price = prices.get(String(course._id));
      return {
        id: String(course._id),
        title: course.title,
        slug: course.slug,
        href: `/courses/${course.slug}`,
        description: course.description ?? null,
        cover: course.cover ?? null,
        access: course.access ?? 'free',
        lessons: course.stats?.lessons ?? 0,
        durationSec: course.stats?.durationSec ?? 0,
        certificate: Boolean(course.certificate),
        rating: { average: course.averageRating ?? null, count: course.reviewsCount ?? 0 },
        instructors: (instructors.get(String(course._id)) ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          href: row.href,
          photo: row.photo,
        })),
        categories: (categories.get(String(course._id)) ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          shortName: row.shortName,
          slug: row.slug,
          href: row.href,
        })),
        price:
          price && currency
            ? {
                amountMinor: price.priceMinor,
                listAmountMinor: price.listPriceMinor,
                earlyEndsAt: price.earlyEndsAt?.toISOString() ?? null,
                currency,
                durationDays: price.durationDays,
              }
            : null,
      };
    };
  }

  private async plans(platform: PlatformDocument, wanted: Slot[]) {
    if (!wanted.length) return;
    const platformId = String(platform._id);

    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const [offers, methods, latest] = await Promise.all([
      this.findStorePlansService.execute(platformId),
      this.findStorePaymentMethodsService.execute(platformId, currency),
      this.findPublishedCoursesService.execute(platformId, 1),
    ]);
    const anyCourse = (latest[0] as { slug?: string } | undefined)?.slug ?? null;

    type Populated = { _id?: unknown; title?: string; slug?: string } | null;
    const cards: RenderedPlanCard[] = offers.map((offer) => {
      const raw = (offer.scope === OfferScope.COURSE ? [offer.course] : offer.scope === OfferScope.BUNDLE ? offer.courses : []) as unknown as Populated[];
      const courses = raw
        .filter((item): item is { _id: unknown; title: string; slug: string } => Boolean(item?.title && item.slug))
        .map((item) => ({ id: String(item._id), title: item.title, slug: item.slug, href: `/courses/${item.slug}` }));
      const target = offer.scope === OfferScope.ALL ? anyCourse : (courses[0]?.slug ?? null);
      const price = offerPrice(offer);

      return {
        id: String(offer._id),
        title: offer.title,
        scope: offer.scope.toUpperCase(),
        priceMinor: price.priceMinor,
        listPriceMinor: price.listPriceMinor,
        earlyEndsAt: price.earlyEndsAt?.toISOString() ?? null,
        currency,
        durationDays: offer.durationDays ?? null,
        courses,
        checkoutHref:
          methods.length && target
            ? `${CHECKOUT_PAGE_PATH}?course=${encodeURIComponent(target)}&offer=${String(offer._id)}`
            : null,
      };
    });
    const byId = new Map(cards.map((card) => [card.id, card]));
    for (const slot of wanted) {
      const picked = this.pickedOffers(slot);
      this.set(slot, picked.length ? picked.map((id) => byId.get(id)).filter(Boolean) : cards);
    }
  }

  private pickedOffers(slot: Slot): string[] {
    const key =
      slot.field.type === 'offers'
        ? slot.key
        : Object.entries(slot.schema ?? {}).find(([, field]) => field.type === 'offers')?.[0];
    const value = key ? slot.target.settings[key] : undefined;
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  }

  private async blogPosts(platformId: string, slots: Slot[]) {
    if (!slots.length) return;
    const space = blogSpaceOfPlatform(platformId);
    await Promise.all(
      slots.map(async (slot) => {
        const settings = slot.target.settings as Record<string, unknown>;
        const source = typeof settings.source === 'string' ? settings.source : 'latest';
        const limit = Math.min(Math.max(Number(settings.limit) || 3, 1), slot.field.max ?? 12);
        const ids = source === 'manual' && Array.isArray(slot.value) ? (slot.value as unknown[]).filter((id): id is string => typeof id === 'string') : [];
        const posts = await this.findStoreBlogService.pick(space, {
          ids,
          category: source === 'category' && typeof settings.category === 'string' ? settings.category : null,
          tag: source === 'tag' && typeof settings.tag === 'string' ? settings.tag : null,
          limit,
        });
        this.set(
          slot,
          posts.map((post) => ({
            id: post.id,
            title: post.title,
            slug: post.slug,
            href: BLOG_PATHS.post(post.slug),
            excerpt: post.excerpt,
            cover: post.cover,
            category: post.category ? { name: post.category.name, href: BLOG_PATHS.category(post.category.slug) } : null,
            author: post.author ? { name: post.author.name, avatar: post.author.avatar } : null,
            publishedAt: post.publishedAt.toISOString(),
            readingMinutes: post.readingMinutes,
          })),
        );
      }),
    );
  }

  private async instructors(platformId: string, slots: Slot[]) {
    if (!slots.length) return;
    const picked = (slot: Slot) =>
      Array.isArray(slot.value) ? (slot.value as unknown[]).filter((id): id is string => typeof id === 'string') : [];

    const needsAll = slots.some((slot) => !picked(slot).length);
    const [chosen, all] = await Promise.all([
      this.findStoreInstructorsService.byIds(platformId, [...new Set(slots.flatMap(picked))]),
      needsAll ? this.findStoreInstructorsService.list(platformId) : Promise.resolve([]),
    ]);
    const stats = await this.findStoreInstructorsService.stats(platformId, [...chosen, ...all].map((row) => row.id));
    const byId = new Map([...chosen, ...all].map((row) => [row.id, row]));

    for (const slot of slots) {
      const ids = picked(slot);
      const rows = ids.length ? ids.map((id) => byId.get(id)).filter((row) => Boolean(row)) : all;
      this.set(
        slot,
        rows.slice(0, slot.field.max ?? rows.length).map(
          (row): RenderedInstructorCard => ({
            ...row!,
            courses: stats.get(row!.id)?.courses ?? 0,
            rating: stats.get(row!.id)?.rating ?? { average: null, count: 0 },
          }),
        ),
      );
    }
  }

  private async categories(platformId: string, slots: Slot[]) {
    if (!slots.length) return;
    const { categories, counts } = await this.findStoreCategoriesService.tree(platformId);
    const card = (row: StoreCategory): RenderedCategoryCard => ({
      id: row.id,
      slug: row.slug,
      href: row.href,
      name: row.name,
      shortName: row.shortName,
      description: row.description,
      icon: row.icon,
      cover: row.cover,
      courses: counts.get(row.id) ?? 0,
    });
    const group = (row: StoreCategory): RenderedCategoryGroup => ({
      ...card(row),
      children: row.parent ? [] : categories.filter((child) => child.parent === row.id).map(card),
    });
    const byId = new Map(categories.map((row) => [row.id, row]));
    const roots = categories.filter((row) => !row.parent);

    for (const slot of slots) {
      const ids = Array.isArray(slot.value) ? (slot.value as unknown[]).filter((id): id is string => typeof id === 'string') : [];
      const rows = ids.length ? ids.map((id) => byId.get(id)).filter((row): row is StoreCategory => Boolean(row)) : roots;
      this.set(slot, rows.slice(0, slot.field.max ?? rows.length).map(group));
    }
  }

  private async timetable(platformId: string, slots: Slot[]) {
    const wanted = slots.filter((slot) => slot.value === true);
    if (!wanted.length) return;
    const rows = await this.findStoreTimetableService.execute(platformId);
    for (const slot of wanted) this.set(slot, rows);
  }

  private async payments(platform: PlatformDocument, slots: Slot[]) {
    const wanted = slots.filter((slot) => slot.value === true);
    if (!wanted.length) return;
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const methods = await this.findStorePaymentMethodsService.execute(String(platform._id), currency);

    const seen = new Set<string>();
    const logos = methods
      .map((installation) => getProvider(installation.provider))
      .filter((provider) => !seen.has(provider.key) && seen.add(provider.key))
      .map((provider) => ({ key: provider.key, name: provider.name, logo: provider.logo }));
    for (const slot of wanted) this.set(slot, logos);
  }
}
