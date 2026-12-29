import { revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';

const EXPIRE_NOW = { expire: 0 } as const;

const MAX_TAGS = 50;

const secretMatches = (given: string, expected: string): boolean => {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;

  if (!expected) {
    return Response.json({ error: 'إبطال الكاش غير مفعّل' }, { status: 503 });
  }

  const given = request.headers.get('x-revalidate-secret') ?? '';
  if (!secretMatches(given, expected)) {
    return Response.json({ error: 'غير مصرّح' }, { status: 401 });
  }

  let tags: unknown;
  try {
    ({ tags } = (await request.json()) as { tags?: unknown });
  } catch {
    return Response.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string' || !tag)) {
    return Response.json({ error: 'يجب أن تكون tags مصفوفة نصوص' }, { status: 400 });
  }

  if (tags.length > MAX_TAGS) {
    return Response.json({ error: `الحد الأقصى ${MAX_TAGS} tag` }, { status: 400 });
  }

  for (const tag of tags as string[]) revalidateTag(tag, EXPIRE_NOW);

  return Response.json({ revalidated: tags.length, at: Date.now() });
}
