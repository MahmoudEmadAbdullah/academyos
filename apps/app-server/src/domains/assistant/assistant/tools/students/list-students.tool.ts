import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, id, pageOf, text } from '../tool.helpers';
import { PlatformAccountStatus, PlatformAction } from '@academyos/enums';

export const listStudentsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listStudents',
      description:
        'يعرض طلاب المنصّة — الأحدث تسجيلًا أولًا — باسمهم وبريدهم ورقمهم وحالتهم. بيبحث بالاسم أو البريد أو الرقم، وبيفلتر بالحالة أو بمجموعة. استخدمها لـ«طلابي»، «آخر طالب»، «دوّر على طالب»، «الموقوفين»، «طلاب مجموعة كذا».',
      parameters: {
        type: 'object',
        properties: {
          search: { type: 'string', description: 'اسم أو بريد أو رقم موبايل' },
          status: {
            type: 'string',
            enum: Object.values(PlatformAccountStatus),
            description: 'active أو suspended',
          },
          groupId: {
            type: 'string',
            description: 'id مجموعة من listStudentGroups',
          },
          ...PAGE_PARAMS,
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const result = await ctx.services.listPlatformStudents.execute({
        platform: ctx.platformId,
        ...pageOf(args),
        search: text(args.search),
        group: text(args.groupId),
        status: Object.values(PlatformAccountStatus).includes(args.status)
          ? args.status
          : undefined,
      });

      return {
        students: result.data.map((row) => ({
          id: id(row._id),
          name: row.displayName || row.accountDoc?.fullname || null,
          email: row.accountDoc?.email ?? null,
          phone: row.phone ?? null,
          status: row.status,
          joinedAt: row.joinedAt,
          lastSeenAt: row.lastSeenAt ?? row.accountDoc?.lastSeenAt ?? null,
        })),
        pagination: result.pagination,
      };
    } catch (error) {
      return toolFailure('list_students_failed', error);
    }
  },
};
