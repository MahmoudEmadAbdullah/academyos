import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, pageOf } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

export const listCertificatesTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listCertificates',
      description:
        'يعرض الشهادات اللي صدرت لطلاب المنصّة — الأحدث أولًا — بكود التحقّق واسم الطالب بالعربي والإنجليزي والكورس وتاريخ الإصدار. مفيش بحث ولا فلترة — ترقيم بس.',
      parameters: {
        type: 'object',
        properties: { ...PAGE_PARAMS },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const { page, limit } = pageOf(args);
      const result = await ctx.services.findPlatformCertificates.execute(
        ctx.platformId,
        { page, limit },
      );
      return {
        certificates: result.rows.map(({ certificate, student }) => ({
          code: certificate.code,
          studentNameAr: certificate.studentNameAr,
          studentNameEn: certificate.studentNameEn,
          studentEmail: student.email ?? undefined,
          studentPhone: student.phone ?? undefined,
          courseTitle: certificate.courseTitle,
          issuedAt: certificate.issuedAt,
        })),
        pagination: { page, limit, totalItems: result.total },
      };
    } catch (error) {
      return toolFailure('list_certificates_failed', error);
    }
  },
};
