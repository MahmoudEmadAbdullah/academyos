import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

const OUTLINE_LIMIT = 30;

export const getCourseTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_COURSES_READ],
  schema: {
    type: 'function',
    function: {
      name: 'getCourse',
      description:
        'تفاصيل كورس واحد بالـid: حالته، مجاني ولا مدفوع، عدد الأقسام والدروس والجاهز منها، وأول الدروس بالترتيب. الـid من listCourses.',
      parameters: {
        type: 'object',
        properties: {
          courseId: {
            type: 'string',
            description: 'id الكورس كما رجع من listCourses',
          },
        },
        required: ['courseId'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const courseId = text(args.courseId);
    if (!courseId) return toolError('invalid_course_id', 'id الكورس مطلوب');

    try {
      const course = await ctx.services.findPlatformCourse.execute(
        ctx.platformId,
        courseId,
      );
      const [outline, ready] = await Promise.all([
        ctx.services.getCourseOutline.execute(course._id as never),
        ctx.services.getCourseOutline.execute(course._id as never, {
          onlyReady: true,
        }),
      ]);
      const readyIds = new Set(ready.lessons.map((lesson) => id(lesson._id)));

      return {
        course: {
          id: id(course._id),
          title: course.title,
          slug: course.slug,
          description: course.description,
          status: course.status,
          access: course.access ?? null,
          certificate: Boolean(course.certificate),
          publishedAt: course.publishedAt,
          sections: outline.sections.length,
          lessons: outline.lessons.length,
          readyLessons: readyIds.size,
          outline: outline.lessons.slice(0, OUTLINE_LIMIT).map((lesson) => ({
            title: lesson.title,
            kind: lesson.kind,
            ready: readyIds.has(id(lesson._id)),
          })),
        },
      };
    } catch (error) {
      return toolFailure('get_course_failed', error, { courseId });
    }
  },
};
