import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { toMB } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const getMediaUsageTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_MEDIA_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getMediaUsage',
      description:
        'المساحة المستهلكة من تخزين الوسائط: المستعمل والحدّ الأقصى وعدد الملفات. استخدمها لـ«مستهلك قد إيه؟»، «فاضل مساحة قد إيه؟».',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const usage = await ctx.services.getPlatformMediaUsage.execute(
        ctx.platformId,
      );
      return {
        usedMB: toMB(usage.usedBytes),
        quotaMB: usage.quotaBytes === null ? 'unlimited' : toMB(usage.quotaBytes),
        files: usage.files,
      };
    } catch (error) {
      return toolFailure('media_usage_failed', error);
    }
  },
};
