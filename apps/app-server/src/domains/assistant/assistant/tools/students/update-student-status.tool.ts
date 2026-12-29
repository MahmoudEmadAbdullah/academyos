import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAccountStatus, PlatformAction } from '@academyos/enums';

export const updateStudentStatusTool: ToolDefinition = {
  write: true,
  page: '/students',
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'updateStudentStatus',
      description:
        'وقّف طالب / اوقف طالب / فعّل طالب: يوقّف طالب عن المنصّة أو يفعّله تاني. الإيقاف بيقفل جلساته المفتوحة فورًا. لطالب واحد بالـid من listStudents — مفيش إيقاف جماعي. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          studentId: {
            type: 'string',
            description: 'id الطالب من listStudents',
          },
          status: {
            type: 'string',
            enum: Object.values(PlatformAccountStatus),
            description: 'suspended = إيقاف، active = تفعيل',
          },
        },
        required: ['studentId', 'status'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const studentId = text(args.studentId);
    if (!studentId) return toolError('invalid_student_id', 'id الطالب مطلوب');
    if (!Object.values(PlatformAccountStatus).includes(args.status)) {
      return toolError('invalid_status', 'الحالة لازم active أو suspended', {
        status: args.status,
      });
    }

    try {
      const student = await ctx.services.setStudentStatus.execute(
        ctx.platformId,
        studentId,
        args.status,
      );
      return {
        ok: true,
        student: {
          id: id(student._id),
          name: student.displayName,
          status: student.status,
        },
      };
    } catch (error) {
      return toolFailure('update_student_status_failed', error, { studentId });
    }
  },
};
