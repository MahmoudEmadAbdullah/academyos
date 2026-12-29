import { Injectable } from '@nestjs/common';
import { FindTranslationsService, TranslationIndex } from 'src/domains/translations/translations/services';
import { translatableKeys, translationKey } from 'src/domains/translations/translations/translation.util';
import { THEME_TEXT_EN } from '../../themes/seeds/theme-text.en';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import {
  RenderedCategoryCard,
  RenderedCategoryGroup,
  RenderedCourseCard,
  RenderedInstructorCard,
  RenderedPageBody,
  RenderedPlanCard,
  RenderedSection,
} from '../dto/rendered-page.dto';
import { translateInstructor } from 'src/domains/courses/instructors/utils/instructor-translation.util';
import { translateCategory } from 'src/domains/courses/categories/utils/category-translation.util';
import { TranslationResourceType } from '@academyos/enums';

export interface TranslatePageInput {
  platformId: string;
  locale: string;
  defaultLocale: string;
  version: ThemeVersionDocument;
  pageKey: string;
  page: RenderedPageBody;
  sections: RenderedSection[];
}

type Dictionary = Readonly<Record<string, string>>;

interface ResolvedMenuLike {
  id?: string | null;
  items?: ResolvedMenuItemLike[];
}
interface ResolvedMenuItemLike {
  id?: string;
  title: string;
  children?: ResolvedMenuItemLike[];
}

@Injectable()
export class TranslateRenderedPageService {
  constructor(private readonly findTranslationsService: FindTranslationsService) {}

  async execute(input: TranslatePageInput): Promise<void> {
    const dictionary: Dictionary = input.locale === 'en' ? THEME_TEXT_EN : {};
    const fromTeacher = input.locale !== input.defaultLocale;
    if (!fromTeacher && !Object.keys(dictionary).length) return;

    const { courses, plans, menus, instructors, categoryGroups } = this.collectResolved(input.sections);
    const people = [...instructors, ...courses.flatMap((card) => card.instructors ?? [])];
    const tags: (RenderedCategoryCard | RenderedCourseCard['categories'][number])[] = [
      ...categoryGroups.flatMap((group) => [group, ...group.children]),
      ...courses.flatMap((card) => card.categories ?? []),
    ];
    const index: TranslationIndex = fromTeacher
      ? await this.findTranslationsService.execute(input.platformId, input.locale, [
          input.pageKey,
          ...input.sections.map((section) => translationKey(TranslationResourceType.SECTION, section.id)),
          ...courses.map((card) => translationKey(TranslationResourceType.COURSE, card.id)),
          ...plans.flatMap((card) => [
            translationKey(TranslationResourceType.OFFER, card.id),
            ...card.courses.map((course) => translationKey(TranslationResourceType.COURSE, course.id)),
          ]),
          ...menus.flatMap((menu) => (menu.id ? [translationKey(TranslationResourceType.MENU, menu.id)] : [])),
          ...people.map((person) => translationKey(TranslationResourceType.INSTRUCTOR, person.id)),
          ...new Set(tags.map((tag) => translationKey(TranslationResourceType.COURSE_CATEGORY, tag.id))),
        ])
      : new Map();

    const pick = (key: string, path: string, value: unknown): unknown => {
      if (typeof value !== 'string' || !value) return value;
      return index.get(key)?.get(path)?.value ?? dictionary[value.trim()] ?? value;
    };

    this.translatePage(input, pick);
    this.translateSections(input, pick);
    for (const card of courses) this.translateCourse(card, pick);
    for (const card of plans) {
      card.title = pick(translationKey(TranslationResourceType.OFFER, card.id), 'title', card.title) as string;
      for (const course of card.courses) {
        course.title = pick(translationKey(TranslationResourceType.COURSE, course.id), 'title', course.title) as string;
      }
    }
    for (const person of people) {
      const fields = index.get(translationKey(TranslationResourceType.INSTRUCTOR, person.id));
      if (fields) translateInstructor(person, (path) => fields.get(path)?.value || undefined);
    }
    for (const tag of tags) {
      const fields = index.get(translationKey(TranslationResourceType.COURSE_CATEGORY, tag.id));
      if (fields) translateCategory(tag, (path) => fields.get(path)?.value || undefined);
    }
    for (const menu of menus) {
      const key = menu.id ? translationKey(TranslationResourceType.MENU, menu.id) : '';
      this.translateMenuItems(menu.items ?? [], (item) => pick(key, `items.${item.id}.title`, item.title) as string);
    }
  }

  private translatePage(input: TranslatePageInput, pick: (key: string, path: string, value: unknown) => unknown) {
    const { page, pageKey } = input;
    page.title = pick(pageKey, 'title', page.title) as string;
    page.seo.title = pick(pageKey, 'seo.title', page.seo.title) as string | null;
    page.seo.description = pick(pageKey, 'seo.description', page.seo.description) as string | null;
  }

  private translateSections(input: TranslatePageInput, pick: (key: string, path: string, value: unknown) => unknown) {
    const widgets = new Map(input.version.widgetCatalog.map((widget) => [widget.key, widget]));
    for (const section of input.sections) {
      const widget = widgets.get(section.widget);
      if (!widget) continue;
      const key = translationKey(TranslationResourceType.SECTION, section.id);

      for (const field of translatableKeys(widget.settingsSchema as never)) {
        section.settings[field] = pick(key, `settings.${field}`, section.settings[field]);
      }
      const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, { settingsSchema?: never }>;
      for (const block of section.blocks) {
        for (const field of translatableKeys(blockSchemas[block.type]?.settingsSchema)) {
          block.settings[field] = pick(key, `blocks.${block.id}.${field}`, block.settings[field]);
        }
      }
    }
  }

  private translateCourse(card: RenderedCourseCard, pick: (key: string, path: string, value: unknown) => unknown) {
    const key = translationKey(TranslationResourceType.COURSE, card.id);
    card.title = pick(key, 'title', card.title) as string;
    card.description = pick(key, 'description', card.description) as string | null;
  }

  private translateMenuItems(items: ResolvedMenuItemLike[], title: (item: ResolvedMenuItemLike) => string) {
    for (const item of items) {
      item.title = title(item);
      this.translateMenuItems(item.children ?? [], title);
    }
  }

  private collectResolved(sections: RenderedSection[]) {
    const courses: RenderedCourseCard[] = [];
    const plans: RenderedPlanCard[] = [];
    const menus: ResolvedMenuLike[] = [];
    const instructors: RenderedInstructorCard[] = [];
    const categoryGroups: RenderedCategoryGroup[] = [];

    const visit = (resolved: Record<string, unknown> | undefined) => {
      for (const value of Object.values(resolved ?? {})) {
        if (Array.isArray(value)) {
          for (const item of value as Record<string, unknown>[]) {
            if (!item || typeof item !== 'object') continue;
            if ('checkoutHref' in item && 'scope' in item) plans.push(item as unknown as RenderedPlanCard);
            else if ('slug' in item && 'access' in item) courses.push(item as unknown as RenderedCourseCard);
            else if ('subjects' in item && 'courses' in item && 'href' in item) instructors.push(item as unknown as RenderedInstructorCard);
            else if ('shortName' in item && 'children' in item) categoryGroups.push(item as unknown as RenderedCategoryGroup);
          }
        } else if (value && typeof value === 'object' && 'handle' in value && 'items' in value) {
          menus.push(value as ResolvedMenuLike);
        }
      }
    };
    for (const section of sections) {
      visit(section.resolved);
      for (const block of section.blocks) visit(block.resolved);
    }
    return { courses, plans, menus, instructors, categoryGroups };
  }
}
