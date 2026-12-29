import type { ToolContext, ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { text } from '../tool.helpers';
import { looksLikeOrderCode, toOrderRow } from './order.mapper';
import { PlatformAction } from '@academyos/enums';

export const findOrder = (ctx: ToolContext, reference: string) =>
  looksLikeOrderCode(reference)
    ? ctx.services.findPlatformOrder.byCode(ctx.platformId, reference)
    : ctx.services.findPlatformOrder.execute(ctx.platformId, reference);

export const getOrderTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getOrder',
      description:
        'تفاصيل طلب واحد بكوده (EE-XXXXXX) أو الـid: الحالة، العرض والكورسات اللي بيفتحها، المبلغ، سبب الرفض لو اترفض، وسجلّ أحداثه. مابترجّعش بيانات الطالب — دي من listOrders.',
      parameters: {
        type: 'object',
        properties: {
          orderId: {
            type: 'string',
            description: 'كود الطلب (EE-XXXXXX) أو id من listOrders',
          },
        },
        required: ['orderId'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const orderId = text(args.orderId);
    if (!orderId) return toolError('invalid_order_id', 'كود الطلب مطلوب');

    try {
      const order = await findOrder(ctx, orderId);
      const snapshot = order.snapshot;
      return {
        order: {
          ...toOrderRow(order as never),
          durationDays: snapshot.durationDays ?? null,
          courses: snapshot.courseTitles?.length
            ? snapshot.courseTitles
            : snapshot.courseTitle
              ? [snapshot.courseTitle]
              : [],
          rejectionReason: order.rejectionReason ?? undefined,
          events: order.events.map((event) => ({
            at: event.at,
            kind: event.kind,
            note: event.note ?? undefined,
          })),
        },
      };
    } catch (error) {
      return toolFailure('get_order_failed', error, { orderId });
    }
  },
};
