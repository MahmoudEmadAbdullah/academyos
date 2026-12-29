import type { ToolDefinition } from '../../shared/tool.types';
import { clientAction } from '../../shared/client-action';
import { toolError } from '../../shared/tool-error';
import { text } from '../tool.helpers';

export const navigateTool: ToolDefinition = {
  isClientAction: true,
  schema: {
    type: 'function',
    function: {
      name: 'navigate',
      description: [
        'ينقل المستخدم فعليًا لصفحة في داشبورد منصّته. استخدمها لما يقول «افتح/ودّيني/حوّلني/خدني على صفحة ...».',
        'كل المسارات بتبدأ بـ /platform/<معرّف المنصّة> — المعرّف في السياق (سطر «معرّف المنصّة»). بدّل <p> بيه:',
        '• نظرة عامة: /platform/<p>',
        '• الكورسات: /platform/<p>/courses · كورس محدّد: /platform/<p>/courses/<id من listCourses> · باقات الاشتراك: /platform/<p>/courses/offers · الكوبونات: /platform/<p>/courses/coupons',
        '• الطلاب: /platform/<p>/students · متابعة الطلاب (اللي وقفوا): /platform/<p>/students/at-risk · المجموعات: /platform/<p>/students/groups · شهادات الإتمام: /platform/<p>/courses/certificates',
        '• المالية — الطلبات: /platform/<p>/payments · مراجعة التحويلات: /platform/<p>/payments/review · طلبات لم تكتمل: /platform/<p>/payments/recovery · طرق الدفع: /platform/<p>/payments/methods',
        '• الوسائط: /platform/<p>/media · القوالب: /platform/<p>/theme · القوائم: /platform/<p>/theme/menus · الإعدادات: /platform/<p>/settings · الفريق والصلاحيات: /platform/<p>/settings/team',
        '• التحليلات: /platform/<p>/analytics · الامتحانات: /platform/<p>/exams · بنوك الأسئلة: /platform/<p>/exams/banks',
        'ماتخترعش مسار مش في القايمة دي. وماتستخدمهاش لمجرّد عرض بيانات — للتنقّل الفعلي بس.',
      ].join('\n'),
      parameters: {
        type: 'object',
        properties: {
          to: {
            type: 'string',
            description: 'المسار — لازم يبدأ بـ /platform/<معرّف المنصّة>',
          },
          label: {
            type: 'string',
            description: 'وصف قصير للوجهة بلغة المحادثة (اختياري)',
          },
        },
        required: ['to'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const to = text(args.to);
    if (!to) return toolError('invalid_path', 'المسار مطلوب');

    const base = `/platform/${ctx.subdomain}`;
    if (
      to !== base &&
      !to.startsWith(`${base}/`) &&
      !to.startsWith(`${base}?`)
    ) {
      return toolError('unsafe_path', `المسار لازم يبدأ بـ ${base}`, { to });
    }
    if (to.includes('..') || to.includes('//'))
      return toolError('unsafe_path', 'مسار غير صالح', { to });

    return clientAction(
      { name: 'navigate', args: { to }, label: text(args.label) },
      { ok: true, navigatedTo: to },
    );
  },
};
