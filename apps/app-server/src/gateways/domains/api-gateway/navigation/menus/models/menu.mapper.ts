import { MenuDocument, MenuItem } from 'src/domains/navigation/menus/schemas/menu.schema';
import { ApiMenu, ApiMenuItem } from './menu.model';

const toItem = (item: MenuItem): ApiMenuItem => ({
  id: item.id,
  title: item.title,
  type: item.type,
  value: item.value ?? null,
  newTab: Boolean(item.newTab),
  children: (item.children ?? []).map((child) => ({ ...toItem(child), children: undefined as never })),
});

export function toApiMenu(menu: MenuDocument): ApiMenu {
  return {
    _id: String(menu._id),
    scid: menu.scid,
    title: menu.title,
    handle: menu.handle,
    items: (menu.items ?? []).map(toItem),
    updatedAt: menu.updatedAt,
  };
}
