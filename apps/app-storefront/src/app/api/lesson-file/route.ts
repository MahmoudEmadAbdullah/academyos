import { NextResponse } from 'next/server';
import { getLessonContent } from '@/lib/courses';
import { lessonHref, loginHref } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const course = url.searchParams.get('course') ?? '';
  const lesson = url.searchParams.get('lesson') ?? '';
  const file = url.searchParams.get('file');
  if (!course || !lesson) return new Response('الدرس غير موجود', { status: 404 });

  const here = lessonHref(course, lesson);
  const student = await readStudent();
  if (!student) return redirectTo(loginHref(here));

  const content = await getLessonContent(course, lesson).catch(() => null);
  const open = content && content !== 'locked' ? content.lesson : null;
  const target = file ? open?.attachments.find((row) => row.id === file)?.url : open?.download?.url;

  return redirectTo(target ?? here);
}

function redirectTo(location: string) {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store, private', 'Referrer-Policy': 'no-referrer' },
  });
}
