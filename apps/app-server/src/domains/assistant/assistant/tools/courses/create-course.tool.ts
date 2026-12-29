import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const createCourseTool: ToolDefinition = {
  write: true,
  limit: 'courses',
  page: (result) => (result.course?.id ? `/courses/${result.course.id}` : '/courses'),
  requiredActions: [PlatformAction.PLATFORM_COURSES_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'createCourse',
      description:
        'اعمل كورس / انشئ كورس / ضيف كورس: ينشئ كورس جديد **مسوّدة فاضية** بعنوان ومدرّس (إجباري) ووصف اختياري. لو المستخدم ماقالش المدرّس، اسأله واعرض عليه أسماء المدرّسين اللي بترجع في الخطأ — ماتختارش بنفسك. الأقسام والدروس والسعر بيتضافوا من صفحة الكورس — مفيش أداة ليهم. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'عنوان الكورس' },
          instructor: { type: 'string', description: 'اسم مدرّس الكورس كما هو في قائمة مدرّسي المنصّة' },
          description: { type: 'string', description: 'وصف قصير (اختياري)' },
        },
        required: ['title', 'instructor'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const title = text(args.title);
    if (!title) return toolError('invalid_title', 'عنوان الكورس مطلوب');

    const rows = await ctx.services.findPlatformInstructors.execute(ctx.platformId);
    const names = rows.map((row) => row.instructor.name);
    const wanted = (text(args.instructor) ?? '').trim();
    const match =
      rows.find((row) => row.instructor.name.trim() === wanted) ??
      (wanted ? rows.filter((row) => row.instructor.name.includes(wanted)) : []).find((_, __, all) => all.length === 1);
    if (!match) {
      return toolError(
        rows.length ? 'instructor_required' : 'no_instructors',
        rows.length
          ? `يُرجى تحديد مدرّس الكورس من: ${names.join('، ')}`
          : 'لا يوجد مدرّسون في المنصّة بعد — يُرجى إضافة مدرّس من «الكورسات ← المدرّسون» أولًا',
      );
    }

    try {
      const instructors = await ctx.services.setCourseInstructors.validate(ctx.platformId, [String(match.instructor._id)]);
      const course = await ctx.services.createCourse.execute(
        ctx.platformId,
        ctx.userId,
        {
          title,
          description: text(args.description),
          instructors,
        },
      );
      return {
        created: true,
        course: {
          id: id(course._id),
          title: course.title,
          slug: course.slug,
          status: course.status,
          instructor: match.instructor.name,
        },
        path: `/platform/${ctx.subdomain}/courses/${id(course._id)}`,
      };
    } catch (error) {
      return toolFailure('create_course_failed', error);
    }
  },
};
