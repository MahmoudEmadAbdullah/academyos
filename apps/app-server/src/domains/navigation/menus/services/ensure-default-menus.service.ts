import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import { DEFAULT_MENUS, DefaultMenuItem } from 'src/shared/constants';
import { Menu, MenuDocument, MenuItem } from '../schemas/menu.schema';

export const toMenuItems = (items: DefaultMenuItem[]): MenuItem[] =>
  items.map((item) => ({
    id: `mi_${ulid()}`,
    title: item.title,
    type: item.type,
    value: item.value ?? null,
    newTab: false,
    children: toMenuItems(item.children ?? []),
  }));

@Injectable()
export class EnsureDefaultMenusService {
  constructor(@InjectModel(Menu.name) private readonly model: Model<MenuDocument>) {}

  async execute(platformId: string): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    if (await this.model.exists({ platform })) return;

    try {
      await this.model.insertMany(
        DEFAULT_MENUS.map((menu) => ({ platform, handle: menu.handle, title: menu.title, items: toMenuItems(menu.items) })),
        { ordered: false },
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }
}
