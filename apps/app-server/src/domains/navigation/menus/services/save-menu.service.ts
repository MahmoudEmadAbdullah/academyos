import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import { MENU_LIMITS } from 'src/shared/constants';
import { Menu, MenuDocument, MenuItem } from '../schemas/menu.schema';
import { FindPlatformMenuService } from './find-platform-menu.service';
import { MENU_HANDLE_PATTERN } from '@academyos/constants';
import { MenuItemType } from '@academyos/enums';

export interface MenuItemInput {
  id?: string | null;
  title: string;
  type: MenuItemType;
  value?: string | null;
  newTab?: boolean;
  children?: MenuItemInput[];
}

export interface SaveMenuInput {
  title: string;
  handle: string;
  items: MenuItemInput[];
}

const URL_PATTERN = /^(https?:\/\/|\/|#|mailto:|tel:)/;
const PAGE_KEY_PATTERN = /^[a-z][a-z0-9-]*$/;

@Injectable()
export class SaveMenuService {
  constructor(
    @InjectModel(Menu.name) private readonly model: Model<MenuDocument>,
    private readonly findPlatformMenuService: FindPlatformMenuService,
  ) {}

  async execute(platformId: string, id: string | null, input: SaveMenuInput): Promise<MenuDocument> {
    const platform = new Types.ObjectId(platformId);
    const title = input.title?.trim();
    const handle = input.handle?.trim().toLowerCase();

    if (!title || title.length > MENU_LIMITS.title) throw new BadRequestException('اسم القائمة مطلوب (٦٠ حرفًا بحدّ أقصى)');
    if (!MENU_HANDLE_PATTERN.test(handle)) {
      throw new BadRequestException('يتكوّن المعرّف من أحرف إنجليزية صغيرة وأرقام وشرطات — مثل main-menu');
    }

    const items = this.normalize(input.items ?? [], 1);
    if (this.count(items) > MENU_LIMITS.items) throw new BadRequestException(`الحدّ الأقصى ${MENU_LIMITS.items} بند في القائمة`);
    await this.assertCourses(platform, items);

    try {
      if (!id) {
        const total = await this.model.countDocuments({ platform, deleted: false });
        if (total >= MENU_LIMITS.menus) throw new BadRequestException(`الحدّ الأقصى ${MENU_LIMITS.menus} قائمة للمنصّة`);
        return await this.model.create({ platform, title, handle, items });
      }

      const menu = await this.findPlatformMenuService.execute(platformId, id);
      menu.title = title;
      menu.handle = handle;
      menu.items = items;
      menu.markModified('items');
      return await menu.save();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException(`توجد قائمة أخرى بالمعرّف «${handle}»`);
      throw error;
    }
  }

  private normalize(items: MenuItemInput[], depth: number): MenuItem[] {
    return items.map((item) => {
      const title = item.title?.trim();
      if (!title || title.length > MENU_LIMITS.title) throw new BadRequestException('يحتاج كل بند إلى اسم (٦٠ حرفًا بحدّ أقصى)');
      if (!Object.values(MenuItemType).includes(item.type)) throw new BadRequestException(`نوع بند غير معروف: ${item.type}`);

      const value = this.value(item.type, item.value, title);
      const children = item.children ?? [];
      if (children.length && depth >= MENU_LIMITS.depth) {
        throw new BadRequestException('تدعم القائمة مستويين فقط — لا يمكن وضع بند فرعي داخل بند فرعي');
      }

      return {
        id: item.id && /^mi_[0-9A-Z]{26}$/.test(item.id) ? item.id : `mi_${ulid()}`,
        title,
        type: item.type,
        value,
        newTab: item.type === MenuItemType.URL && Boolean(item.newTab),
        children: this.normalize(children, depth + 1),
      };
    });
  }

  private value(type: MenuItemType, raw: string | null | undefined, title: string): string | null {
    const value = raw?.trim() || null;
    switch (type) {
      case MenuItemType.COURSE:
        if (!value || !Types.ObjectId.isValid(value)) throw new BadRequestException(`«${title}»: يُرجى اختيار الكورس`);
        return value;
      case MenuItemType.PAGE:
        if (!value || !PAGE_KEY_PATTERN.test(value)) throw new BadRequestException(`«${title}»: يُرجى اختيار الصفحة`);
        return value;
      case MenuItemType.URL:
        if (!value || !URL_PATTERN.test(value)) throw new BadRequestException(`«${title}»: يجب أن يبدأ الرابط بـ / أو https://`);
        return value;
      default:
        return null;
    }
  }

  private async assertCourses(platform: Types.ObjectId, items: MenuItem[]): Promise<void> {
    const ids = this.flatten(items)
      .filter((item) => item.type === MenuItemType.COURSE)
      .map((item) => new Types.ObjectId(item.value as string));
    if (!ids.length) return;

    const found = await this.model.db
      .collection('courses')
      .countDocuments({ _id: { $in: ids }, platform, deleted: false });
    if (found !== new Set(ids.map(String)).size) throw new BadRequestException('أحد كورسات القائمة غير موجود في المنصّة');
  }

  private flatten = (items: MenuItem[]): MenuItem[] => items.flatMap((item) => [item, ...this.flatten(item.children ?? [])]);
  private count = (items: MenuItem[]): number => this.flatten(items).length;
}
