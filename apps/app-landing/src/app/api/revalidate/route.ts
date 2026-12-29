import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

const EXPIRE_NOW = { expire: 0 } as const;

const ALLOWED_TAGS = new Set(["site:blog"]);

const secretMatches = (given: string, expected: string): boolean => {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) return Response.json({ error: "cache revalidation is disabled" }, { status: 503 });

  if (!secretMatches(request.headers.get("x-revalidate-secret") ?? "", expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let tags: unknown;
  try {
    ({ tags } = (await request.json()) as { tags?: unknown });
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }
  if (!Array.isArray(tags) || !tags.length || tags.some((tag) => typeof tag !== "string" || !ALLOWED_TAGS.has(tag))) {
    return Response.json({ error: "unknown tags" }, { status: 400 });
  }

  for (const tag of tags as string[]) revalidateTag(tag, EXPIRE_NOW);
  return Response.json({ revalidated: tags.length, at: Date.now() });
}
