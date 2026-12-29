import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import { Menu, MenuDocument, MenuItem } from '../schemas/menu.schema';
import { MenuItemType } from '@academyos/enums';

const hasLink = (items: MenuItem[], url: string): boolean =>
  items.some((item) => (item.type === MenuItemType.URL && item.value === url) || hasLink(item.children ?? [], url));

@Injectable()
export class AddMenuLinkService {
  constructor(@InjectModel(Menu.name) private readonly model: Model<MenuDocument>) {}

  async execute(platformId: string, handle: string, link: { title: string; url: string }): Promise<boolean> {
    const platform = new Types.ObjectId(platformId);
    const menu = await this.model.findOne({ platform, handle, deleted: false }).lean();
    if (!menu || hasLink(menu.items ?? [], link.url)) return false;

    const firstPage = (menu.items ?? []).findIndex((item) => item.type === MenuItemType.PAGE);
    const position = firstPage === -1 ? (menu.items ?? []).length : firstPage;
    const item = { id: `mi_${ulid()}`, title: link.title, type: MenuItemType.URL, value: link.url, newTab: false, children: [] };

    const result = await this.model.updateOne(
      { _id: menu._id, platform, deleted: false, items: { $not: { $elemMatch: { type: MenuItemType.URL, value: link.url } } } },
      { $push: { items: { $each: [item], $position: position } } },
    );
    return result.modifiedCount > 0;
  }
}
