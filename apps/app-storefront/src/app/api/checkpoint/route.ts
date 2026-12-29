import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { ANSWER_CHECKPOINT } from '@/lib/queries';
import { studentRequest } from '@/lib/student-session';

interface Body {
  course?: unknown;
  lesson?: unknown;
  checkpoint?: unknown;
  answer?: unknown;
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  const course = typeof body.course === 'string' ? body.course : '';
  const lesson = typeof body.lesson === 'string' ? body.lesson : '';
  const checkpoint = typeof body.checkpoint === 'string' ? body.checkpoint : '';
  const answer = Number(body.answer);
  if (!course || !lesson || !checkpoint || !Number.isInteger(answer) || answer < 0) {
    return Response.json({ error: 'الإجابة غير صالحة' }, { status: 400 });
  }

  const host = await resolveHost();

  try {
    const data = await studentRequest<{
      answerCheckpoint: { correct: boolean; passed: boolean; attempts: number };
    }>(ANSWER_CHECKPOINT, { input: { host, course, lesson, checkpoint, answer } });

    const { correct, passed } = data.answerCheckpoint;
    return Response.json({ correct, passed });
  } catch (error) {
    if (error instanceof Error && error.message === 'NO_SESSION') {
      return Response.json({ error: 'يُرجى تسجيل الدخول من جديد' }, { status: 401 });
    }
    if (error instanceof ApiError && (error.statusCode === 400 || error.statusCode === 404)) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    const denied = error instanceof ApiError && /ACCESS_REQUIRED|TOKEN|SESSION/.test(error.code ?? '');
    return Response.json({ error: 'تعذّر تسجيل الإجابة. يُرجى المحاولة مرّة أخرى.' }, { status: denied ? 401 : 502 });
  }
}
