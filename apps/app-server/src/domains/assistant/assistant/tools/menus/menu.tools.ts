import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const listMenusTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_THEME_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listMenus',
      description:
        'يعرض قوائم التنقّل في موقع المنصّة (القائمة الرئيسية، قائمة الفوتر...) بعدد روابط كل واحدة.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const menus = await ctx.services.findPlatformMenus.execute(
        ctx.platformId,
      );
      return {
        menus: menus.map((menu) => ({
          id: id(menu._id),
          title: menu.title,
          handle: menu.handle,
          itemsCount: menu.items?.length ?? 0,
        })),
      };
    } catch (error) {
      return toolFailure('list_menus_failed', error);
    }
  },
};

export const getMenuTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_THEME_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getMenu',
      description:
        'تفاصيل قائمة تنقّل واحدة بروابطها. الـid من listMenus. التعديل من صفحة القوائم — مفيش أداة ليه.',
      parameters: {
        type: 'object',
        properties: { menuId: { type: 'string', description: 'id القائمة' } },
        required: ['menuId'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const menuId = text(args.menuId);
    if (!menuId) return toolError('invalid_menu_id', 'id القائمة مطلوب');

    try {
      const menu = await ctx.services.findPlatformMenu.execute(
        ctx.platformId,
        menuId,
      );
      return {
        menu: {
          id: id(menu._id),
          title: menu.title,
          handle: menu.handle,
          itemsCount: menu.items?.length ?? 0,
          links: (menu.items ?? []).map((item) => ({
            title: item.title,
            type: item.type,
            value: item.value ?? undefined,
          })),
        },
      };
    } catch (error) {
      return toolFailure('get_menu_failed', error, { menuId });
    }
  },
};
