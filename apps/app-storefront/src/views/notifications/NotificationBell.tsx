'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/client';
import type { EnumValue, NotificationUrgency } from '@academyos/enums';

interface StudentNotification {
  _id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  urgency: EnumValue<typeof NotificationUrgency>;
  readAt: string | null;
  createdAt: string;
}

interface Page {
  unread: number;
  hasMore: boolean;
  items: StudentNotification[];
}

const ENDPOINT = '/account/notifications';
const LOCK = 'academyos:student-notifications';
const CHANNEL = 'academyos:student-notifications';

const backoff = (attempt: number) => Math.min(30_000, 1_000 * 2 ** attempt) * (0.8 + Math.random() * 0.4);

export function NotificationBell() {
  const { m, f, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const apply = useCallback((data: Page | null) => {
    if (!data) return setFailed(true);
    setUnread(data.unread);
    setPage(data);
    setFailed(false);
  }, []);
  const load = useCallback(() => fetchPage().then(apply), [apply]);

  useEffect(() => {
    let alive = true;
    void fetchPage().then((data) => alive && apply(data));
    return () => {
      alive = false;
    };
  }, [apply]);

  useEffect(() => {
    const abort = new AbortController();
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL);
    channel?.addEventListener('message', () => void load());

    const lead = () =>
      new Promise<void>((done) => {
        let attempt = 0;
        let source: EventSource | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const changed = () => {
          void load();
          channel?.postMessage('changed');
        };
        const connect = () => {
          source = new EventSource('/account/notifications/stream');
          source.addEventListener('hello', () => {
            attempt = 0;
            changed();
          });
          source.addEventListener('notification', changed);
          source.addEventListener('read', changed);
          source.addEventListener('resync', changed);
          source.onerror = () => {
            if (source?.readyState !== EventSource.CLOSED) return;
            timer = setTimeout(connect, backoff(attempt++));
          };
        };
        connect();
        abort.signal.addEventListener('abort', () => {
          source?.close();
          if (timer) clearTimeout(timer);
          done();
        });
      });

    if (typeof navigator !== 'undefined' && navigator.locks) {
      navigator.locks.request(LOCK, { signal: abort.signal }, lead).catch(() => undefined);
    } else {
      void lead();
    }
    return () => {
      abort.abort();
      channel?.close();
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const mark = async (input: { ids: string[] } | { all: true }) => {
    const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }).catch(() => null);
    if (!response?.ok) return;
    const now = new Date().toISOString();
    const ids = 'ids' in input ? new Set(input.ids) : null;
    setUnread(((await response.json()) as { unread: number }).unread);
    setPage((current) =>
      current ? { ...current, items: current.items.map((item) => (!item.readAt && (!ids || ids.has(item._id)) ? { ...item, readAt: now } : item)) } : current,
    );
  };

  const loadMore = async () => {
    const last = page?.items.at(-1)?._id;
    if (!last) return;
    setMore(true);
    try {
      const response = await fetch(`${ENDPOINT}?before=${last}`, { cache: 'no-store' });
      if (response.ok) {
        const next = (await response.json()) as Page;
        setPage((current) => (current ? { ...next, items: [...current.items, ...next.items] } : next));
      }
    } finally {
      setMore(false);
    }
  };

  const openItem = (item: StudentNotification) => {
    if (!item.readAt) void mark({ ids: [item._id] });
    if (item.link && /^\/(?!\/)/.test(item.link)) {
      setOpen(false);
      router.push(item.link);
    }
  };

  const items = page?.items ?? [];
  const ago = relativeTime(locale);

  return (
    <div className="sc-bell" ref={root}>
      <button
        type="button"
        className="sc-bell__button"
        aria-label={m.notifications.bell(unread)}
        aria-expanded={open}
        onClick={() => {
          if (!open) void load();
          setOpen(!open);
        }}
      >
        <BellIcon />
        {unread > 0 && (
          <span className="sc-bell__count" aria-hidden="true">
            {unread > 99 ? `${f.number(99)}+` : f.number(unread)}
          </span>
        )}
      </button>

      {open && (
        <div className="sc-bell__panel" role="dialog" aria-label={m.notifications.title}>
          <div className="sc-bell__head">
            <strong>{m.notifications.title}</strong>
            <button type="button" className="sc-bell__mark" disabled={!unread} onClick={() => void mark({ all: true })}>
              <CheckIcon />
              {m.notifications.markAll}
            </button>
          </div>

          <div className="sc-bell__list">
            {failed && !items.length ? (
              <p className="sc-bell__empty">{m.notifications.failed}</p>
            ) : !items.length ? (
              <div className="sc-bell__empty">
                <BellIcon />
                <strong>{m.notifications.empty}</strong>
                <span>{m.notifications.emptyHint}</span>
              </div>
            ) : (
              <ul>
                {items.map((item) => (
                  <li key={item._id}>
                    <button type="button" className="sc-bell__item" data-unread={!item.readAt || undefined} data-urgent={item.urgency === 'high' || undefined} onClick={() => openItem(item)}>
                      <TypeIcon type={item.type} />
                      <span className="sc-bell__text">
                        <span className="sc-bell__title">{item.title}</span>
                        <span className="sc-bell__body">{item.body}</span>
                        <time dateTime={item.createdAt}>{ago(item.createdAt)}</time>
                      </span>
                      <span className="sc-bell__dot" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {page?.hasMore && (
              <button type="button" className="sc-bell__more" disabled={more} onClick={() => void loadMore()}>
                {m.notifications.loadMore}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

async function fetchPage(): Promise<Page | null> {
  try {
    const response = await fetch(ENDPOINT, { cache: 'no-store' });
    return response.ok ? ((await response.json()) as Page) : null;
  } catch {
    return null;
  }
}

function relativeTime(locale: string) {
  const format = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'ar-EG', { numeric: 'auto' });
  return (iso: string) => {
    const seconds = Math.min(0, (new Date(iso).getTime() - Date.now()) / 1000);
    const steps: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86_400], ['hour', 3_600], ['minute', 60]];
    for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    return format.format(0, 'second');
  };
}

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

function BellIcon() {
  return (
    <svg {...svg}>
      <path d="M10 5a2 2 0 1 1 4 0 7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6" />
      <path d="M9 17v1a3 3 0 0 0 6 0v-1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...svg} width={16} height={16}>
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

function TypeIcon({ type }: { type: string }) {
  const paths: Record<string, React.ReactNode> = {
    'student.order_paid': <path d="M5 12l5 5L20 7" />,
    'student.order_rejected': (
      <>
        <path d="M12 9v4" />
        <path d="M12 16h.01" />
        <path d="M10.4 3.9L2.6 17.5A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.5L13.6 3.9a1.8 1.8 0 0 0-3.2 0" />
      </>
    ),
    'student.certificate': (
      <>
        <circle cx="12" cy="9" r="5" />
        <path d="M9 13.5L8 21l4-2 4 2-1-7.5" />
      </>
    ),
    'student.exam_result': (
      <>
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 14l2 2 4-4" />
      </>
    ),
    'student.session_soon': (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
      </>
    ),
  };
  return (
    <span className="sc-bell__icon">
      {paths[type] ? <svg {...svg}>{paths[type]}</svg> : <BellIcon />}
    </span>
  );
}
