import { resolveHost } from '@/lib/host';
import { MARK_STUDENT_NOTIFICATIONS_READ, STUDENT_NOTIFICATIONS } from '@/lib/queries';
import { studentRequest } from '@/lib/student-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const before = new URL(request.url).searchParams.get('before');
  try {
    const data = await studentRequest<{ studentNotifications: unknown }>(STUDENT_NOTIFICATIONS, {
      host: await resolveHost(),
      before: before && /^[a-f0-9]{24}$/.test(before) ? before : null,
    });
    return Response.json(data.studentNotifications);
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 401 });
  }
}

export async function POST(request: Request) {
  let body: { ids?: unknown; all?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'bad body' }, { status: 400 });
  }
  const ids = Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string').slice(0, 100) : null;
  if (body.all !== true && !ids?.length) return Response.json({ error: 'nothing' }, { status: 400 });

  try {
    const data = await studentRequest<{ markStudentNotificationsRead: { unread: number } }>(MARK_STUDENT_NOTIFICATIONS_READ, {
      input: { host: await resolveHost(), ...(body.all === true ? { all: true } : { ids }) },
    });
    return Response.json(data.markStudentNotificationsRead);
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 401 });
  }
}
