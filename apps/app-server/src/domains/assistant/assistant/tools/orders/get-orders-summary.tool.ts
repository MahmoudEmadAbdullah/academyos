import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { toMajor } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const getOrdersSummaryTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getOrdersSummary',
      description:
        'أرقام المبيعات: كام طلب مستني مراجعة، كام طلب مدفوع إجمالًا، وإيراد آخر ٣٠ يوم. استخدمها لـ«مبيعاتي»، «إيرادي»، «كسبت كام الشهر ده؟». الفترة ثابتة ٣٠ يوم ومفيش تفصيل حسب الكورس — لو المستخدم طلب غير كده قوله إنه مش متاح.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const summary = await ctx.services.summarizePlatformOrders.execute(
        ctx.platformId,
      );
      return {
        awaitingReview: summary.awaitingReview,
        paidCount: summary.paidCount,
        revenue30d: toMajor(summary.revenue30dMinor),
        currency: ctx.currency,
      };
    } catch (error) {
      return toolFailure('orders_summary_failed', error);
    }
  },
};
