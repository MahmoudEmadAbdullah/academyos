import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { id } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const listStudentGroupsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listStudentGroups',
      description:
        'مجموعات الطلاب / الجروبات: يعرض مجموعات الطلاب (زي «مجموعة السبت») بعدد أعضائها والكورسات المفتوحة ليها وأكواد الانضمام الشغّالة. استخدمها كمان عشان تجيب id مجموعة باسمها قبل أي أداة أكواد.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const groups = await ctx.services.findStudentGroups.execute(
        ctx.platformId,
      );
      return {
        groups: groups.map((group) => ({
          id: id(group._id),
          name: group.name,
          color: group.color ?? null,
          members: group.stats?.members ?? 0,
          grants: group.stats?.grants ?? 0,
          activeCodes: group.stats?.activeCodes ?? 0,
        })),
      };
    } catch (error) {
      return toolFailure('list_groups_failed', error);
    }
  },
};
