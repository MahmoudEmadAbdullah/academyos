import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DEFAULT_MENUS } from 'src/shared/constants';
import { FindPublishedCoursesByIdsService } from 'src/domains/courses/courses/services';
import { Menu, MenuDocument, MenuItem } from '../schemas/menu.schema';
import { toMenuItems } from './ensure-default-menus.service';
import { MenuItemType } from '@academyos/enums';

export interface ResolvedMenuItem {
  id: string;
  title: string;
  href: string;
  newTab: boolean;
  children: ResolvedMenuItem[];
}

export interface ResolvedMenu {
  id: string | null;
  handle: string;
  title: string;
  items: ResolvedMenuItem[];
}

export interface ResolveMenusContext {
  pageSlugs: Map<string, string>;
}

@Injectable()
export class ResolveMenusService {
  constructor(
    @InjectModel(Menu.name) private readonly model: Model<MenuDocument>,
    private readonly findPublishedCoursesByIdsService: FindPublishedCoursesByIdsService,
  ) {}

  async execute(platformId: string, handles: string[], context: ResolveMenusContext): Promise<Record<string, ResolvedMenu>> {
    const wanted = [...new Set(handles.filter(Boolean))];
    if (!wanted.length) return {};

    const platform = new Types.ObjectId(platformId);
    const [menus, everCreated] = await Promise.all([
      this.model.find({ platform, handle: { $in: wanted }, deleted: false }).lean(),
      this.model.exists({ platform }),
    ]);

    const sources = new Map<string, { id: string | null; title: string; items: MenuItem[] }>(
      menus.map((menu) => [menu.handle, { id: String(menu._id), title: menu.title, items: menu.items }]),
    );
    if (!everCreated) {
      for (const fallback of DEFAULT_MENUS) {
        if (wanted.includes(fallback.handle)) sources.set(fallback.handle, { id: null, title: fallback.title, items: toMenuItems(fallback.items) });
      }
    }

    const courseIds = [...sources.values()].flatMap((menu) => this.courseIds(menu.items));
    const courses = await this.findPublishedCoursesByIdsService.execute(platformId, courseIds);
    const courseSlugs = new Map(courses.map((course) => [String(course._id), course.slug as string]));

    const result: Record<string, ResolvedMenu> = {};
    for (const handle of wanted) {
      const menu = sources.get(handle);
      result[handle] = {
        id: menu?.id ?? null,
        handle,
        title: menu?.title ?? '',
        items: menu ? this.resolveItems(menu.items, courseSlugs, context.pageSlugs) : [],
      };
    }
    return result;
  }

  private resolveItems(items: MenuItem[], courses: Map<string, string>, pages: Map<string, string>): ResolvedMenuItem[] {
    const resolved: ResolvedMenuItem[] = [];
    for (const item of items) {
      const children = this.resolveItems(item.children ?? [], courses, pages);
      const href = this.href(item, courses, pages);
      if (!href && !children.length) continue;
      resolved.push({ id: item.id, title: item.title, href: href ?? '#', newTab: Boolean(item.newTab), children });
    }
    return resolved;
  }

  private href(item: MenuItem, courses: Map<string, string>, pages: Map<string, string>): string | null {
    switch (item.type) {
      case MenuItemType.HOME:
        return '/';
      case MenuItemType.COURSES:
        return '/courses';
      case MenuItemType.ACCOUNT:
        return '/account';
      case MenuItemType.COURSE: {
        const slug = item.value ? courses.get(item.value) : undefined;
        return slug ? `/courses/${slug}` : null;
      }
      case MenuItemType.PAGE:
        return (item.value && pages.get(item.value)) ?? null;
      case MenuItemType.URL:
        return item.value;
      default:
        return null;
    }
  }

  private courseIds(items: MenuItem[]): string[] {
    return items.flatMap((item) => [
      ...(item.type === MenuItemType.COURSE && item.value ? [item.value] : []),
      ...this.courseIds(item.children ?? []),
    ]);
  }
}
