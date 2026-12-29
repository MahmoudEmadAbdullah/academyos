import { resolveHost } from '@/lib/host';
import { TRACK_EVENTS } from '@/lib/queries';
import { visitorRequest } from '@/lib/student-session';
import { relayHeaders, visitorIp } from '@/lib/visitor-ip';

const BATCH_MAX = 20;
const BODY_MAX_BYTES = 16_000;

interface Body {
  visitor?: unknown;
  session?: unknown;
  events?: unknown;
  referrer?: unknown;
  utm?: { source?: unknown; medium?: unknown; campaign?: unknown } | null;
}

const text = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value ? value.slice(0, max) : null;

export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });

  let body: Body;
  try {
    const raw = await request.text();
    if (raw.length > BODY_MAX_BYTES) return done;
    body = JSON.parse(raw) as Body;
  } catch {
    return done;
  }

  const visitor = text(body.visitor, 64);
  const session = text(body.session, 64);
  if (!visitor || !session || !Array.isArray(body.events) || !body.events.length) return done;

  const events = body.events.slice(0, BATCH_MAX).map((raw) => {
    const event = (raw ?? {}) as Record<string, unknown>;
    const entity = event.entity as { kind?: unknown; id?: unknown } | undefined;
    return {
      id: text(event.id, 64) ?? '',
      type: text(event.type, 40) ?? '',
      path: text(event.path, 300),
      entity: entity && text(entity.kind, 20) && text(entity.id, 80) ? { kind: String(entity.kind), id: String(entity.id) } : null,
      value: typeof event.value === 'number' && Number.isFinite(event.value) ? event.value : null,
      term: text(event.term, 80),
    };
  });

  const forwarded: Record<string, string> = {};
  const agent = request.headers.get('user-agent');
  if (agent) forwarded['user-agent'] = agent;
  Object.assign(forwarded, relayHeaders(visitorIp(request.headers)));
  for (const name of ['cf-ipcountry', 'cf-ipcity', 'x-vercel-ip-country', 'x-vercel-ip-city']) {
    const value = request.headers.get(name);
    if (value) forwarded[name] = value;
  }

  try {
    await visitorRequest(
      TRACK_EVENTS,
      {
        input: {
          host: await resolveHost(),
          visitor,
          session,
          events,
          referrer: text(body.referrer, 500),
          utm: body.utm
            ? {
                source: text(body.utm.source, 80),
                medium: text(body.utm.medium, 80),
                campaign: text(body.utm.campaign, 80),
              }
            : null,
        },
      },
      forwarded,
    );
  } catch {
  }

  return done;
}
