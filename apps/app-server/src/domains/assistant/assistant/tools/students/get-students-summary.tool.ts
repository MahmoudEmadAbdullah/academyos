import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PlatformAction } from '@academyos/enums';

export const getStudentsSummaryTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getStudentsSummary',
      description:
        'عدد الطلاب وأرقامهم: الإجمالي، النشطين، الموقوفين، واللي سجّلوا آخر ٣٠ يوم. استخدمها لـ«كام طالب عندي؟»، «كام طالب سجّل الشهر ده؟». الفترة ثابتة ٣٠ يوم — مفيش أسبوع ولا فترة مخصّصة.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      return await ctx.services.summarizePlatformStudents.execute(
        ctx.platformId,
      );
    } catch (error) {
      return toolFailure('students_summary_failed', error);
    }
  },
};
