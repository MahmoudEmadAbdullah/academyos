import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Course } from 'src/domains/courses/courses/schemas/course.schema';
import { CourseSection } from 'src/domains/courses/courses/schemas/course-section.schema';
import { Lesson } from 'src/domains/courses/courses/schemas/lesson.schema';
import { Offer } from 'src/domains/commerce/offers/schemas/offer.schema';
import { Menu, MenuItem } from 'src/domains/navigation/menus/schemas/menu.schema';
import { PlatformLegalPage } from 'src/domains/platforms/platform-legal/schemas/platform-legal-page.schema';
import { PlatformTheme } from 'src/domains/themes/platform-themes/schemas/platform-theme.schema';
import { ThemePage } from 'src/domains/themes/theme-pages/schemas/theme-page.schema';
import { ThemeVersion } from 'src/domains/themes/themes/schemas/theme-version.schema';
import { translatableKeys, translationKey } from '../../translations/translation.util';
import { BlogCategory } from 'src/domains/blog/blog/schemas/blog-category.schema';
import { BlogPost } from 'src/domains/blog/blog/schemas/blog-post.schema';
import { blogTranslationRows } from 'src/domains/blog/blog/utils/blog-translation.util';
import { blogSpaceOfPlatform } from 'src/shared/constants';
import { Instructor } from 'src/domains/courses/instructors/schemas/instructor.schema';
import { joinSubjects } from 'src/domains/courses/instructors/utils/instructor-translation.util';
import { CourseCategory } from 'src/domains/courses/categories/schemas/course-category.schema';
import { buildCategoryTree } from 'src/domains/courses/categories/utils/category.util';
import {
  LessonKind,
  ThemePageKind,
  ThemePageState,
  TranslationKind,
  TranslationResourceType,
} from '@academyos/enums';

export interface SourceFieldRow {
  path: string;
  label: string;
  value: string;
  multiline: boolean;
}

export interface SourceEntry {
  key: string;
  type: TranslationResourceType;
  label: string;
  fields: SourceFieldRow[];
}

export interface SourceItem {
  kind: TranslationKind;
  id: string;
  title: string;
  entries: SourceEntry[];
}

type Lean = Record<string, any>;

const MULTILINE_TYPES = new Set(['textarea', 'richtext']);

@Injectable()
export class BuildTranslationSourcesService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async execute(platformId: string, only?: { kind: TranslationKind; id: string }): Promise<SourceItem[]> {
    const platform = new Types.ObjectId(platformId);
    const want = (kind: TranslationKind) => !only || only.kind === kind;

    const [pages, courses, offers, menus, legal, blog, instructors, categories] = await Promise.all([
      want(TranslationKind.PAGE) ? this.pages(platform, only?.id) : [],
      want(TranslationKind.COURSE) ? this.courses(platform, only?.id) : [],
      want(TranslationKind.OFFER) ? this.offers(platform, only?.id) : [],
      want(TranslationKind.MENU) ? this.menus(platform, only?.id) : [],
      want(TranslationKind.LEGAL) ? this.legal(platform, only?.id) : [],
      want(TranslationKind.BLOG) ? this.blog(platformId, only?.id) : [],
      want(TranslationKind.INSTRUCTOR) ? this.instructors(platform, only?.id) : [],
      want(TranslationKind.CATEGORY) ? this.categories(platform, only?.id) : [],
    ]);
    return [...pages, ...courses, ...offers, ...menus, ...legal, ...blog, ...instructors, ...categories];
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private model(name: string): Model<any> {
    return this.connection.model(name);
  }

  private async pages(platform: Types.ObjectId, onlyKey?: string): Promise<SourceItem[]> {
    const installed = await this.model(PlatformTheme.name)
      .findOne({ platform, isActive: true, deleted: false }, { themeVersion: 1 })
      .lean<Lean>();
    if (!installed) return [];

    const [version, rows] = await Promise.all([
      this.model(ThemeVersion.name).findById(installed.themeVersion, { widgetCatalog: 1 }).lean<Lean>(),
      this.model(ThemePage.name)
        .find({ platformTheme: installed._id, state: ThemePageState.PUBLISHED, deleted: false, ...(onlyKey ? { key: onlyKey } : {}) })
        .sort({ kind: 1, createdAt: 1 })
        .lean<Lean[]>(),
    ]);
    const widgets = new Map<string, Lean>((version?.widgetCatalog ?? []).map((widget: Lean) => [widget.key, widget]));

    return rows.map((page) => {
      const entries: SourceEntry[] = [];
      if (page.kind !== ThemePageKind.GROUP) {
        const seo = page.seo ?? {};
        const meta = [
          { path: 'title', label: 'title', value: page.title, multiline: false },
          { path: 'seo.title', label: 'seo.title', value: seo.title, multiline: false },
          { path: 'seo.description', label: 'seo.description', value: seo.description, multiline: true },
        ].filter((field): field is SourceFieldRow => typeof field.value === 'string' && Boolean(field.value.trim()));
        if (meta.length) {
          entries.push({
            key: translationKey(TranslationResourceType.PAGE, `${String(installed._id)}:${page.key}`),
            type: TranslationResourceType.PAGE,
            label: 'page',
            fields: meta,
          });
        }
      }

      for (const section of page.sections ?? []) {
        if (!section.visible) continue;
        const widget = widgets.get(section.widget);
        if (!widget) continue;
        const fields = this.sectionFields(section, widget);
        if (!fields.length) continue;
        entries.push({
          key: translationKey(TranslationResourceType.SECTION, section.id),
          type: TranslationResourceType.SECTION,
          label: widget.name ?? section.widget,
          fields,
        });
      }
      return { kind: TranslationKind.PAGE, id: page.key, title: page.title, entries };
    });
  }

  private sectionFields(section: Lean, widget: Lean): SourceFieldRow[] {
    const rows: SourceFieldRow[] = [];
    const add = (path: string, schema: Lean, key: string, value: unknown, prefix = '') => {
      if (typeof value !== 'string' || !value.trim()) return;
      const field = schema?.[key] ?? {};
      rows.push({ path, label: `${prefix}${field.label ?? key}`, value, multiline: MULTILINE_TYPES.has(field.type) });
    };

    for (const key of translatableKeys(widget.settingsSchema)) add(`settings.${key}`, widget.settingsSchema, key, section.settings?.[key]);
    const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, Lean>;
    (section.blocks ?? []).forEach((block: Lean, index: number) => {
      const schema = blockSchemas[block.type];
      const prefix = `${schema?.name ?? block.type} ${index + 1} · `;
      for (const key of translatableKeys(schema?.settingsSchema)) {
        add(`blocks.${block.id}.${key}`, schema.settingsSchema, key, block.settings?.[key], prefix);
      }
    });
    return rows;
  }

  private async courses(platform: Types.ObjectId, onlyId?: string): Promise<SourceItem[]> {
    if (onlyId && !Types.ObjectId.isValid(onlyId)) return [];
    const rows = await this.model(Course.name)
      .find({ platform, deleted: false, ...(onlyId ? { _id: new Types.ObjectId(onlyId) } : {}) }, { title: 1, description: 1 })
      .sort({ position: 1, createdAt: -1 })
      .lean<Lean[]>();
    if (!rows.length) return [];

    const ids = rows.map((row) => row._id);
    const [sections, lessons] = await Promise.all([
      this.model(CourseSection.name).find({ course: { $in: ids }, deleted: false }, { course: 1, title: 1 }).sort({ position: 1 }).lean<Lean[]>(),
      this.model(Lesson.name)
        .find({ course: { $in: ids }, deleted: false }, { course: 1, title: 1, kind: 1, body: 1 })
        .sort({ position: 1 })
        .lean<Lean[]>(),
    ]);

    return rows.map((course) => {
      const id = String(course._id);
      const mine = (row: Lean) => String(row.course) === id;
      const entries: SourceEntry[] = [
        {
          key: translationKey(TranslationResourceType.COURSE, id),
          type: TranslationResourceType.COURSE,
          label: 'course',
          fields: [
            { path: 'title', label: 'title', value: course.title, multiline: false },
            { path: 'description', label: 'description', value: course.description, multiline: true },
          ].filter((field): field is SourceFieldRow => typeof field.value === 'string' && Boolean(field.value.trim())),
        },
        ...sections.filter(mine).map((section) => ({
          key: translationKey(TranslationResourceType.COURSE_SECTION, String(section._id)),
          type: TranslationResourceType.COURSE_SECTION,
          label: 'section',
          fields: [{ path: 'title', label: 'title', value: section.title, multiline: false }],
        })),
        ...lessons.filter(mine).map((lesson) => ({
          key: translationKey(TranslationResourceType.LESSON, String(lesson._id)),
          type: TranslationResourceType.LESSON,
          label: 'lesson',
          fields: [
            { path: 'title', label: 'title', value: lesson.title, multiline: false },
            ...(lesson.kind === LessonKind.TEXT && lesson.body?.trim()
              ? [{ path: 'body', label: 'body', value: lesson.body as string, multiline: true }]
              : []),
          ],
        })),
      ];
      return { kind: TranslationKind.COURSE, id, title: course.title, entries: entries.filter((entry) => entry.fields.length) };
    });
  }

  private async offers(platform: Types.ObjectId, onlyId?: string): Promise<SourceItem[]> {
    if (onlyId && !Types.ObjectId.isValid(onlyId)) return [];
    const rows = await this.model(Offer.name)
      .find({ platform, deleted: false, ...(onlyId ? { _id: new Types.ObjectId(onlyId) } : {}) }, { title: 1 })
      .sort({ createdAt: 1 })
      .lean<Lean[]>();
    return rows.map((offer) => ({
      kind: TranslationKind.OFFER,
      id: String(offer._id),
      title: offer.title,
      entries: [
        {
          key: translationKey(TranslationResourceType.OFFER, String(offer._id)),
          type: TranslationResourceType.OFFER,
          label: 'offer',
          fields: [{ path: 'title', label: 'title', value: offer.title, multiline: false }],
        },
      ],
    }));
  }

  private async instructors(platform: Types.ObjectId, onlyId?: string): Promise<SourceItem[]> {
    if (onlyId && !Types.ObjectId.isValid(onlyId)) return [];
    const rows = await this.model(Instructor.name)
      .find(
        { platform, deleted: false, ...(onlyId ? { _id: new Types.ObjectId(onlyId) } : {}) },
        { name: 1, title: 1, bio: 1, subjects: 1 },
      )
      .sort({ position: 1, createdAt: 1 })
      .lean<Lean[]>();
    return rows.map((row) => {
      const id = String(row._id);
      const fields: SourceFieldRow[] = [
        { path: 'name', label: 'name', value: row.name, multiline: false },
        { path: 'title', label: 'specialty', value: row.title ?? '', multiline: false },
        { path: 'bio', label: 'bio', value: row.bio ?? '', multiline: true },
        { path: 'subjects', label: 'subjects', value: joinSubjects(row.subjects ?? []), multiline: false },
      ];
      return {
        kind: TranslationKind.INSTRUCTOR,
        id,
        title: row.name,
        entries: [
          {
            key: translationKey(TranslationResourceType.INSTRUCTOR, id),
            type: TranslationResourceType.INSTRUCTOR,
            label: 'instructor',
            fields: fields.filter((field) => field.value?.trim()),
          },
        ],
      };
    });
  }

  private async categories(platform: Types.ObjectId, onlyId?: string): Promise<SourceItem[]> {
    if (onlyId && !Types.ObjectId.isValid(onlyId)) return [];
    const rows = await this.model(CourseCategory.name)
      .find({ platform, deleted: false }, { parent: 1, name: 1, shortName: 1, description: 1, position: 1, createdAt: 1 })
      .lean<Lean[]>();
    const ordered = buildCategoryTree(rows as { _id: unknown; parent?: unknown }[]).flatMap((node) => [node.row, ...node.children]) as Lean[];
    return ordered
      .filter((row) => !onlyId || String(row._id) === onlyId)
      .map((row) => {
        const id = String(row._id);
        const fields: SourceFieldRow[] = [
          { path: 'name', label: 'name', value: row.name, multiline: false },
          { path: 'shortName', label: 'shortName', value: row.shortName ?? '', multiline: false },
          { path: 'description', label: 'description', value: row.description ?? '', multiline: false },
        ];
        return {
          kind: TranslationKind.CATEGORY,
          id,
          title: row.name,
          entries: [
            {
              key: translationKey(TranslationResourceType.COURSE_CATEGORY, id),
              type: TranslationResourceType.COURSE_CATEGORY,
              label: 'category',
              fields: fields.filter((field) => field.value?.trim()),
            },
          ],
        };
      });
  }

  private async menus(platform: Types.ObjectId, onlyId?: string): Promise<SourceItem[]> {
    if (onlyId && !Types.ObjectId.isValid(onlyId)) return [];
    const rows = await this.model(Menu.name)
      .find({ platform, deleted: false, ...(onlyId ? { _id: new Types.ObjectId(onlyId) } : {}) }, { title: 1, items: 1 })
      .sort({ createdAt: 1 })
      .lean<Lean[]>();

    const flatten = (items: MenuItem[]): SourceFieldRow[] =>
      items.flatMap((item) => [
        { path: `items.${item.id}.title`, label: item.title, value: item.title, multiline: false },
        ...flatten(item.children ?? []),
      ]);

    return rows.map((menu) => ({
      kind: TranslationKind.MENU,
      id: String(menu._id),
      title: menu.title,
      entries: [
        {
          key: translationKey(TranslationResourceType.MENU, String(menu._id)),
          type: TranslationResourceType.MENU,
          label: 'menu',
          fields: flatten(menu.items ?? []).filter((field) => field.value?.trim()),
        },
      ].filter((entry) => entry.fields.length),
    }));
  }

  private async legal(platform: Types.ObjectId, onlyKey?: string): Promise<SourceItem[]> {
    const rows = await this.model(PlatformLegalPage.name)
      .find({ platform, ...(onlyKey ? { key: onlyKey } : {}) }, { key: 1, title: 1, headline: 1, lead: 1, sections: 1 })
      .lean<Lean[]>();
    const order = (key: string) => (key === 'privacy' ? 0 : 1);

    return rows
      .sort((a, b) => order(a.key) - order(b.key))
      .map((page) => ({
        kind: TranslationKind.LEGAL,
        id: page.key,
        title: page.title,
        entries: [
          {
            key: translationKey(TranslationResourceType.LEGAL_PAGE, page.key),
            type: TranslationResourceType.LEGAL_PAGE,
            label: 'legal',
            fields: [
              { path: 'title', label: 'title', value: page.title, multiline: false },
              { path: 'headline', label: 'headline', value: page.headline, multiline: false },
              { path: 'lead', label: 'lead', value: page.lead, multiline: true },
              ...(page.sections ?? []).flatMap((section: Lean) => [
                { path: `sections.${section.id}.title`, label: 'title', value: section.title, multiline: false },
                { path: `sections.${section.id}.body`, label: section.title, value: section.body, multiline: true },
              ]),
            ].filter((field) => typeof field.value === 'string' && field.value.trim()),
          },
        ],
      }));
  }

  private async blog(platformId: string, onlyId?: string): Promise<SourceItem[]> {
    const space = blogSpaceOfPlatform(platformId);
    const items: SourceItem[] = [];

    if (!onlyId || onlyId === 'categories') {
      const categories = await this.model(BlogCategory.name).find({ space }, { name: 1, description: 1 }).sort({ order: 1, createdAt: 1 }).lean<Lean[]>();
      if (categories.length) {
        items.push({
          kind: TranslationKind.BLOG,
          id: 'categories',
          title: 'categories',
          entries: categories.map((category) => ({
            key: translationKey(TranslationResourceType.BLOG_CATEGORY, String(category._id)),
            type: TranslationResourceType.BLOG_CATEGORY,
            label: category.name,
            fields: [
              { path: 'name', label: 'name', value: category.name, multiline: false },
              { path: 'description', label: 'description', value: category.description, multiline: true },
            ].filter((field) => typeof field.value === 'string' && field.value.trim()),
          })),
        });
      }
      if (onlyId) return items;
    }

    if (onlyId && !Types.ObjectId.isValid(onlyId)) return items;
    const posts = await this.model(BlogPost.name)
      .find({ space, deleted: false, ...(onlyId ? { _id: new Types.ObjectId(onlyId) } : {}) }, { title: 1, excerpt: 1, seo: 1, body: 1 })
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean<Lean[]>();
    for (const post of posts) {
      items.push({
        kind: TranslationKind.BLOG,
        id: String(post._id),
        title: post.title,
        entries: [
          {
            key: translationKey(TranslationResourceType.BLOG_POST, String(post._id)),
            type: TranslationResourceType.BLOG_POST,
            label: 'post',
            fields: blogTranslationRows({ title: post.title, excerpt: post.excerpt, seo: post.seo, body: post.body }),
          },
        ],
      });
    }
    return items;
  }
}
