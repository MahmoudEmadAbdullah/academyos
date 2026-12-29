import { cookies } from 'next/headers';
import { resolveHost } from '@/lib/host';
import { RECORD_BLOG_POST_VIEW } from '@/lib/queries';
import { visitorRequest } from '@/lib/student-session';

const VISITOR_COOKIE = 'ee_vid';

export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  try {
    const raw = await request.text();
    if (raw.length > 1000) return done;
    const slug = (JSON.parse(raw) as { slug?: unknown }).slug;
    const visitor = (await cookies()).get(VISITOR_COOKIE)?.value;
    if (typeof slug !== 'string' || !slug || slug.length > 200 || !visitor) return done;
    await visitorRequest(RECORD_BLOG_POST_VIEW, { host: await resolveHost(), slug, visitor });
  } catch {
  }
  return done;
}
