import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { toMajor } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

export const getPlatformHealthTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_ANALYTICS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getPlatformHealth',
      description:
        'مرحلة المنصّة دلوقتي وبقالها فيها قدّ إيه: setup بتتجهّز · stalled واقفة من غير كورس · ready جاهزة ومحدّش التحق · first_students أول طلاب · active نشطة · stable مستقرّة · declining بتتراجع · dormant ساكنة. ومعاها الأرقام اللي اتحسبت منها. استخدمها لـ«المنصّة عاملة إيه؟»، «وضع المنصّة»، «إحنا في أنهي مرحلة؟»، «المنصّة بتكبر ولا بتقع؟». المرحلة محسوبة بقواعد ثابتة — اشرحها من الأرقام اللي راجعة ومتخترعش سببًا.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const view = await ctx.services.getPlatformHealth.execute(ctx.platformId);
      if (!view) return { evaluated: false };

      const { health, metrics } = view;
      return {
        evaluated: true,
        stage: health.stage,
        daysInStage: Math.max(0, Math.floor((Date.now() - health.since.getTime()) / DAY_MS)),
        coursesPublished: metrics?.coursesPublished ?? 0,
        studentsTotal: metrics?.studentsTotal ?? 0,
        enrollments30: metrics?.enrollments30 ?? 0,
        enrollmentsPrev30: metrics?.enrollmentsPrev30 ?? 0,
        enrollments90: metrics?.enrollments90 ?? 0,
        activeLearners30: metrics?.activeLearners30 ?? 0,
        lessonsCompleted30: metrics?.lessonsCompleted30 ?? 0,
        visits30: metrics?.visits30 ?? 0,
        revenue30: toMajor(metrics?.revenue30Minor),
        currency: ctx.currency,
      };
    } catch (error) {
      return toolFailure('platform_health_failed', error);
    }
  },
};
