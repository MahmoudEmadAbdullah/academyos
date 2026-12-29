import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, pageOf, text } from '../tool.helpers';
import { toOrderRow } from './order.mapper';
import { OrderStatus, PlatformAction } from '@academyos/enums';

export const listOrdersTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listOrders',
      description:
        'يعرض طلبات الشراء في المنصّة — الأحدث أولًا — بكودها وحالتها والعرض والطالب والمبلغ. بيفلتر بالحالة وبيبحث بكود الطلب أو اسم/بريد الطالب. استخدمها لـ«طلباتي»، «آخر طلب»، «الطلبات المستنية مراجعة» (status=awaiting_review)، «المدفوعة»، «المرفوضة».',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: Object.values(OrderStatus),
            description:
              'pending = لسه ماتدفعش · awaiting_review = تحويل مستني مراجعة · paid · failed · rejected · expired · refunded',
          },
          search: {
            type: 'string',
            description: 'كود الطلب أو اسم/بريد الطالب',
          },
          ...PAGE_PARAMS,
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const result = await ctx.services.listPlatformOrders.execute({
        platform: ctx.platformId,
        ...pageOf(args),
        search: text(args.search),
        status: Object.values(OrderStatus).includes(args.status)
          ? args.status
          : undefined,
      });
      return {
        orders: result.data.map(toOrderRow),
        pagination: result.pagination,
        currency: ctx.currency,
      };
    } catch (error) {
      return toolFailure('list_orders_failed', error);
    }
  },
};
