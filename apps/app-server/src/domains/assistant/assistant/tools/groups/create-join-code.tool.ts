import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { text } from '../tool.helpers';
import { toJoinCode } from './list-join-codes.tool';
import { PlatformAction } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

export const createJoinCodeTool: ToolDefinition = {
  write: true,
  page: '/students/groups',
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'createJoinCode',
      description:
        'يعمل كود انضمام لمجموعة: الطالب اللي يكتبه بيدخل المجموعة وياخد كورساتها. لازم عدد الاستعمالات ومدّة الصلاحية بالأيام — لو المستخدم ماقالهمش اسأله، ماتفترضش. محتاجة id المجموعة من listStudentGroups. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          groupId: { type: 'string', description: 'id المجموعة' },
          maxUses: {
            type: 'integer',
            minimum: 1,
            description: 'أقصى عدد طلاب يستعملوا الكود',
          },
          expiresInDays: {
            type: 'integer',
            minimum: 1,
            description: 'الكود صالح كام يوم من دلوقتي',
          },
        },
        required: ['groupId', 'maxUses', 'expiresInDays'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const groupId = text(args.groupId);
    if (!groupId) return toolError('invalid_group_id', 'id المجموعة مطلوب');

    const days = Number(args.expiresInDays);
    if (!Number.isInteger(days) || days < 1)
      return toolError(
        'invalid_expiry',
        'مدّة الصلاحية لازم يوم واحد على الأقل',
      );

    try {
      const code = await ctx.services.createJoinCode.execute(
        ctx.platformId,
        groupId,
        {
          maxUses: Number(args.maxUses),
          expiresAt: new Date(Date.now() + days * DAY_MS),
        },
      );
      return { created: true, code: toJoinCode(code) };
    } catch (error) {
      return toolFailure('create_join_code_failed', error, { groupId });
    }
  },
};
