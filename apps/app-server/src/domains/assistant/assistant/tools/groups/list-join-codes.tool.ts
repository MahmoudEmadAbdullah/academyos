import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

interface JoinCodeLike {
  code: string;
  uses: number;
  maxUses: number;
  expiresAt: Date;
  disabled: boolean;
}

export const toJoinCode = (code: JoinCodeLike) => ({
  code: code.code,
  uses: code.uses,
  maxUses: code.maxUses,
  expiresAt: code.expiresAt,
  active:
    !code.disabled &&
    code.uses < code.maxUses &&
    code.expiresAt.getTime() > Date.now(),
});

export const listJoinCodesTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listJoinCodes',
      description:
        'يعرض أكواد انضمام مجموعة معيّنة: الكود، كام مرّة اتستعمل من كام، وتاريخ انتهائه. محتاجة id المجموعة من listStudentGroups.',
      parameters: {
        type: 'object',
        properties: { groupId: { type: 'string', description: 'id المجموعة' } },
        required: ['groupId'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const groupId = text(args.groupId);
    if (!groupId) return toolError('invalid_group_id', 'id المجموعة مطلوب');

    try {
      const group = await ctx.services.findStudentGroup.execute(
        ctx.platformId,
        groupId,
      );
      const codes = await ctx.services.findJoinCodes.execute(
        ctx.platformId,
        group._id as never,
      );
      return {
        group: { id: String(group._id), name: group.name },
        codes: codes.map(toJoinCode),
      };
    } catch (error) {
      return toolFailure('list_join_codes_failed', error, { groupId });
    }
  },
};
