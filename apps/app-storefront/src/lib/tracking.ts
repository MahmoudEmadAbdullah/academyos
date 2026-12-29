import type { EnumValue, StorefrontEvents } from '@academyos/enums';

export type TrackEventType =
  EnumValue<typeof StorefrontEvents>;

interface TrackDetails {
  path?: string;
  entity?: { kind: 'course' | 'lesson' | 'offer' | 'payment_method'; id: string };
  value?: number;
  term?: string;
}

interface QueuedEvent extends TrackDetails {
  id: string;
  type: TrackEventType;
}

interface Session {
  id: string;
  at: number;
  referrer: string | null;
  utm: { source: string | null; medium: string | null; campaign: string | null } | null;
}

const VISITOR_COOKIE = 'ee_vid';
const SESSION_KEY = 'ee_session';
const VISITOR_MAX_AGE_SEC = 400 * 24 * 60 * 60;
const SESSION_IDLE_MS = 30 * 60 * 1000;
const FLUSH_DELAY_MS = 1500;
const BATCH_MAX = 20;
const ENDPOINT = '/api/track';

const queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function visitorId(): string {
  const found = document.cookie.split('; ').find((row) => row.startsWith(`${VISITOR_COOKIE}=`));
  const id = found?.slice(VISITOR_COOKIE.length + 1) || randomId();
  document.cookie = `${VISITOR_COOKIE}=${id}; path=/; max-age=${VISITOR_MAX_AGE_SEC}; samesite=lax`;
  return id;
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
  }
}

function currentSession(): { session: Session; started: boolean } {
  const now = Date.now();
  const existing = readSession();

  if (existing && now - existing.at < SESSION_IDLE_MS) {
    existing.at = now;
    writeSession(existing);
    return { session: existing, started: false };
  }

  const params = new URLSearchParams(location.search);
  const utm = {
    source: params.get('utm_source'),
    medium: params.get('utm_medium'),
    campaign: params.get('utm_campaign'),
  };

  const session: Session = {
    id: randomId(),
    at: now,
    referrer: document.referrer || null,
    utm: utm.source || utm.medium || utm.campaign ? utm : null,
  };
  writeSession(session);
  return { session, started: true };
}

function send(session: Session, events: QueuedEvent[], leaving: boolean): void {
  const body = JSON.stringify({
    visitor: visitorId(),
    session: session.id,
    referrer: session.referrer,
    utm: session.utm,
    events,
  });

  if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'application/json' }))) return;

  void fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

function flush(leaving = false): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.length) return;

  const session = readSession();
  if (!session) return;

  while (queue.length) send(session, queue.splice(0, BATCH_MAX), leaving);
}

function listen(): void {
  if (listening) return;
  listening = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
  window.addEventListener('pagehide', () => flush(true));
}

export function track(type: TrackEventType, details: TrackDetails = {}): void {
  if (typeof window === 'undefined') return;

  try {
    listen();
    const { started } = currentSession();
    if (started) queue.push({ id: randomId(), type: 'session_started', path: location.pathname });

    queue.push({ id: randomId(), type, path: location.pathname, ...details });

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => flush(), FLUSH_DELAY_MS);
  } catch {
  }
}
