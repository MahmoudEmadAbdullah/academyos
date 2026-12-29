import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, id, pageOf, text } from '../tool.helpers';
import { CourseStatus, PlatformAction } from '@academyos/enums';

export const listCoursesTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_COURSES_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listCourses',
      description:
        'يعرض كورسات المنصّة بترتيبها، مع عدد الدروس والدروس الجاهزة والمدّة وحالة النشر. استخدمها لأي طلب عام عن الكورسات («كورساتي»، «آخر كورس»، «الكورسات اللي لسه مسوّدة»، «أنهي كورسات فيها دروس من غير محتوى» = lessons أكبر من readyLessons).',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: Object.values(CourseStatus),
            description: 'draft = مسوّدة، published = منشور',
          },
          search: { type: 'string', description: 'بحث في العنوان أو الرابط' },
          ...PAGE_PARAMS,
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const result = await ctx.services.findPlatformCourses.execute(
        ctx.platformId,
        {
          ...pageOf(args),
          search: text(args.search),
          status: Object.values(CourseStatus).includes(args.status)
            ? args.status
            : undefined,
        },
      );

      return {
        courses: result.data.map((course) => ({
          id: id(course._id),
          title: course.title,
          slug: course.slug,
          status: course.status,
          access: course.access ?? null,
          certificate: Boolean(course.certificate),
          lessons: course.stats?.lessons ?? 0,
          readyLessons: course.stats?.readyLessons ?? 0,
          durationSec: course.stats?.durationSec ?? 0,
          createdAt: course.createdAt,
        })),
        pagination: result.pagination,
      };
    } catch (error) {
      return toolFailure('list_courses_failed', error);
    }
  },
};
