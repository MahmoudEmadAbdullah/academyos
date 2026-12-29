import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { toMajor } from '../tool.helpers';
import {
  AnalyticsPeriod,
  BusinessEvents,
  PlatformAction,
  StorefrontEvents,
} from '@academyos/enums';

const PERIODS = Object.values(AnalyticsPeriod);

const change = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export const getPlatformAnalyticsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_ANALYTICS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getPlatformAnalytics',
      description:
        'أرقام نشاط المنصّة في فترة ومقارنتها بالفترة اللي قبلها: الزيارات ومصادرها ومشاهدات الكورسات، الالتحاق (طلاب بقى ليهم وصول لمحتوى)، الإيراد، الطلاب الجدد، الطلبات المدفوعة، الدروس والكورسات المكتملة. استخدمها لـ«تحليلات المنصّة»، «أداء المنصّة عامل إيه؟»، «نشاط الأسبوع ده»، «كام زائر دخل؟»، «الزوّار جايين منين؟»، «كام طالب التحق الشهر ده؟»، «الطلاب بيذاكروا؟». الأرقام بتبدأ من يوم تفعيل التحليلات — لو الفترة فاضية قول كده ومتخمّنش.',
      parameters: {
        type: 'object',
        properties: {
          period: {
            type: 'string',
            enum: PERIODS,
            description: '7d آخر أسبوع · 30d آخر شهر (الافتراضي) · 90d آخر ٣ شهور · mtd من أول الشهر · ytd من أول السنة',
          },
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const period = PERIODS.includes(args.period as AnalyticsPeriod)
        ? (args.period as AnalyticsPeriod)
        : AnalyticsPeriod.LAST_30_DAYS;

      const analytics = await ctx.services.getPlatformAnalyticsPeriod.execute(ctx.platformId, period);
      const now = analytics.totals.counts;
      const before = analytics.previous.counts;
      const count = (source: Record<string, number>, type: string) => source[type] ?? 0;
      const pair = (type: string) => change(count(now, type), count(before, type));

      return {
        period,
        from: analytics.from,
        to: analytics.to,
        currency: analytics.currency ?? ctx.currency,
        visits: count(now, StorefrontEvents.SESSION_STARTED),
        courseViews: count(now, StorefrontEvents.COURSE_VIEWED),
        checkoutsStarted: count(now, StorefrontEvents.CHECKOUT_STARTED),
        topSources: analytics.sources.slice(0, 3),
        enrollments: count(now, BusinessEvents.ENROLLMENT_GRANTED),
        revenue: toMajor(analytics.totals.revenueMinor),
        newStudents: count(now, BusinessEvents.STUDENT_REGISTERED),
        paidOrders: count(now, BusinessEvents.ORDER_PAID),
        lessonsCompleted: count(now, BusinessEvents.LESSON_COMPLETED),
        coursesCompleted: count(now, BusinessEvents.COURSE_COMPLETED),
        changePercent: {
          visits: pair(StorefrontEvents.SESSION_STARTED),
          enrollments: pair(BusinessEvents.ENROLLMENT_GRANTED),
          revenue: change(analytics.totals.revenueMinor, analytics.previous.revenueMinor),
          newStudents: pair(BusinessEvents.STUDENT_REGISTERED),
          lessonsCompleted: pair(BusinessEvents.LESSON_COMPLETED),
        },
      };
    } catch (error) {
      return toolFailure('platform_analytics_failed', error);
    }
  },
};
