import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const publishCourseTool: ToolDefinition = {
  write: true,
  page: (result) => (result.course?.id ? `/courses/${result.course.id}` : '/courses'),
  requiredActions: [PlatformAction.PLATFORM_COURSES_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'publishCourse',
      description:
        'انشر الكورس / الغي نشره: ينشر كورس للطلاب أو يرجّعه مسوّدة. النشر بيترفض لو الكورس لسه مااتحدّدش مجاني ولا مدفوع، أو مافيهوش درس واحد جاهز — والرسالة بتقول السبب. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          courseId: { type: 'string', description: 'id الكورس' },
          publish: {
            type: 'boolean',
            description: 'true = انشر، false = رجّعه مسوّدة',
          },
        },
        required: ['courseId', 'publish'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const courseId = text(args.courseId);
    if (!courseId) return toolError('invalid_course_id', 'id الكورس مطلوب');
    if (typeof args.publish !== 'boolean')
      return toolError('invalid_publish', 'publish لازم true أو false');

    try {
      const course = await ctx.services.publishCourse.execute(
        ctx.platformId,
        courseId,
        args.publish,
      );
      return {
        ok: true,
        course: {
          id: id(course._id),
          title: course.title,
          status: course.status,
        },
      };
    } catch (error) {
      return toolFailure('publish_course_failed', error, { courseId });
    }
  },
};
