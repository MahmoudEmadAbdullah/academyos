import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { findOrder } from './get-order.tool';
import { PlatformAction } from '@academyos/enums';

export const approveOrderTool: ToolDefinition = {
  write: true,
  page: '/payments/review',
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_REVIEW],
  schema: {
    type: 'function',
    function: {
      name: 'approveOrder',
      description:
        'اقبل الطلب / اقبل التحويل / وافق على الطلب: يقبل تحويل طلب مستني مراجعة: الطلب بيتعلّم مدفوع والكورس بيتفتح للطالب. ⚠️ إنت مابتشوفش صورة الإيصال — نفّذها بس لما المستخدم يطلب القبول صراحةً، وماتقترحهاش من نفسك. لطلب واحد. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          orderId: {
            type: 'string',
            description: 'كود الطلب (EE-XXXXXX) أو id',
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
      const paid = await ctx.services.reviewOrder.approve(
        ctx.platformId,
        id(order._id),
        ctx.userId,
      );
      return { ok: true, order: { code: paid.code, status: paid.status } };
    } catch (error) {
      return toolFailure('approve_order_failed', error, { orderId });
    }
  },
};

export const rejectOrderTool: ToolDefinition = {
  write: true,
  page: '/payments/review',
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_REVIEW],
  schema: {
    type: 'function',
    function: {
      name: 'rejectOrder',
      description:
        'ارفض الطلب / ارفض التحويل: يرفض تحويل طلب مستني مراجعة بسبب. **السبب بيوصل للطالب زي ما هو** في صفحة طلبه وفي بريد — اكتبه بكلام المستخدم، ولو ماقالش سبب اسأله. لطلب واحد. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          orderId: {
            type: 'string',
            description: 'كود الطلب (EE-XXXXXX) أو id',
          },
          reason: { type: 'string', description: 'سبب الرفض — الطالب هيقراه' },
        },
        required: ['orderId', 'reason'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const orderId = text(args.orderId);
    const reason = text(args.reason);
    if (!orderId) return toolError('invalid_order_id', 'كود الطلب مطلوب');
    if (!reason)
      return toolError('reason_required', 'سبب الرفض مطلوب — الطالب هيشوفه');

    try {
      const order = await findOrder(ctx, orderId);
      const rejected = await ctx.services.reviewOrder.reject(
        ctx.platformId,
        id(order._id),
        ctx.userId,
        reason,
      );
      return {
        ok: true,
        order: {
          code: rejected.code,
          status: rejected.status,
          rejectionReason: rejected.rejectionReason,
        },
      };
    } catch (error) {
      return toolFailure('reject_order_failed', error, { orderId });
    }
  },
};
