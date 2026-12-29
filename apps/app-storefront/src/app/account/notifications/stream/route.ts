import { resolveHost } from '@/lib/host';
import { getI18n } from '@/lib/i18n/current';
import { studentNotificationStream } from '@/lib/student-session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const [host, { locale }] = await Promise.all([resolveHost(), getI18n()]);
  let upstream: Response | null = null;
  try {
    upstream = await studentNotificationStream(host, {
      lastEventId: request.headers.get('last-event-id'),
      locale,
      signal: request.signal,
    });
  } catch {
    return new Response(null, { status: 502 });
  }
  if (!upstream) return new Response(null, { status: 401 });
  if (!upstream.ok || !upstream.body) return new Response(null, { status: upstream.status === 401 ? 401 : 502 });

  return new Response(upstream.body, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
      'x-content-type-options': 'nosniff',
    },
  });
}
