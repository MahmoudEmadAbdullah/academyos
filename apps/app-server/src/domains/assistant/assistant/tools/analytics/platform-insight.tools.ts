import type { PlatformInsightDocument } from 'src/domains/intelligence/platform-insights/schemas/platform-insight.schema';
import { presentInsight } from 'src/domains/intelligence/platform-insights/utils/present-insight.util';
import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { InsightSource, PlatformAction } from '@academyos/enums';

const present = (insight: PlatformInsightDocument) => {
  const { _id, numbers: _numbers, source: _source, ...rest } = presentInsight(insight);
  return { id: _id, ...rest };
};

export const getPlatformInsightTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_ANALYTICS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getPlatformInsight',
      description:
        'آخر تحليل متخزّن للمنصّة: درجات من ١٠٠ (المحتوى، الزيارات، التحويل، التفاعل، الإكمال) مع ملاحظات وتوصيات. استخدمها لـ«آخر تحليل»، «التحليل الأسبوعي»، «درجة المنصّة كام؟»، «إيه التوصيات؟». مابتبنيش تحليلًا جديدًا — لو المستخدم طلب تحليلًا جديدًا أو «حلّل المنصّة دلوقتي» استخدم buildPlatformInsight.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const insight = await ctx.services.findPlatformInsights.latest(ctx.platformId);
      return insight ? { found: true, insight: present(insight) } : { found: false };
    } catch (error) {
      return toolFailure('platform_insight_failed', error);
    }
  },
};

export const buildPlatformInsightTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_ANALYTICS_READ],
  timeoutMs: 120_000,
  schema: {
    type: 'function',
    function: {
      name: 'buildPlatformInsight',
      description:
        'يبني تحليلًا جديدًا للمنصّة بأرقام اللحظة: درجات وملاحظات وتوصيات. استخدمها لـ«حلّل المنصّة»، «اعمل تحليل»، «عايز تحليل جديد»، «قيّم أداء المنصّة». مسموح بتحليل جديد واحد كل ٢٤ ساعة — لو رجعت fresh=false فده آخر تحليل موجود مش جديد، وقول للمستخدم اتعمل إمتى وإن الجديد متاح بعد ٢٤ ساعة منه. لو المنصّة لسه مالهاش بيانات كفاية هترجع built=false.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const result = await ctx.services.generatePlatformInsight.execute(ctx.platformId, InsightSource.ASSISTANT);
      if (!result) return { built: false };

      return { built: true, fresh: result.fresh, insight: present(result.insight) };
    } catch (error) {
      return toolFailure('platform_insight_build_failed', error);
    }
  },
};
