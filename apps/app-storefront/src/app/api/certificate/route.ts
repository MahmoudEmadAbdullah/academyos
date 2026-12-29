import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { ISSUE_CERTIFICATE } from '@/lib/queries';
import { studentRequest } from '@/lib/student-session';

export async function POST(request: Request) {
  let body: { course?: unknown; nameAr?: unknown; nameEn?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  const course = typeof body.course === 'string' ? body.course : '';
  const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : '';
  const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim() : '';

  if (!course) return Response.json({ error: 'الكورس مطلوب' }, { status: 400 });
  if (!nameAr || !nameEn) return Response.json({ error: 'يُرجى كتابة اسمك بالعربية وبالإنجليزية' }, { status: 400 });

  try {
    const data = await studentRequest<{ issueCertificate: { certificate: { rawCode: string } } }>(
      ISSUE_CERTIFICATE,
      { input: { host: await resolveHost(), course, nameAr, nameEn } },
    );
    return Response.json({ code: data.issueCertificate.certificate.rawCode });
  } catch (error) {
    if (error instanceof Error && error.message === 'NO_SESSION') {
      return Response.json({ error: 'لا توجد جلسة' }, { status: 401 });
    }
    const message = error instanceof ApiError ? error.message : 'تعذّر الحفظ. يُرجى المحاولة مرّة أخرى.';
    return Response.json({ error: message, errorCode: error instanceof ApiError ? error.code : undefined }, { status: 400 });
  }
}
