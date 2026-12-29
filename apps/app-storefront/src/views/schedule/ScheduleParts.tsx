'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';
import { MEETING_PROVIDER_NAME, sessionState, type MeetingProvider } from '@/lib/schedule-types';
import { OnlineCheckIn, ScanCheckIn } from './AttendParts';
import type {
  AttendanceStatus,
  ClassSessionMode,
  EnumKey,
  EnumValue,
  ScheduleItemKind,
} from '@academyos/enums';

type LiveRow = {
  kind: EnumKey<typeof ScheduleItemKind>;
  id?: string;
  mode?: EnumKey<typeof ClassSessionMode> | null;
  attendance?: EnumValue<typeof AttendanceStatus> | null;
  cancelled?: boolean;
  startsAt: string;
  endsAt: string | null;
  url: string | null;
  meetingProvider: MeetingProvider | null;
  serverNow: string;
};

const TZ = 'Africa/Cairo';

function useServerClock(serverNow: string, step: number): number {
  const server = Date.parse(serverNow);
  const [now, setNow] = useState(server);
  useEffect(() => {
    const offset = server - Date.now();
    const tick = () => setNow(Date.now() + offset);
    tick();
    const timer = window.setInterval(tick, step);
    return () => window.clearInterval(timer);
  }, [server, step]);
  return now;
}

const parts = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(total / 86_400), h: Math.floor((total % 86_400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
};

export function LiveSession({ row }: { row: LiveRow }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const now = useServerClock(row.serverNow, 1000);
  const state = sessionState(row.startsAt, row.endsAt, now);
  const refreshed = useRef(false);
  const clock = useMemo(
    () => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: TZ }),
    [locale],
  );

  useEffect(() => {
    if (state.phase === 'ended' && !refreshed.current) {
      refreshed.current = true;
      router.refresh();
    }
  }, [state.phase, router]);

  const live = m.schedule.live;
  const session = row.kind === 'SESSION';
  const provider = row.meetingProvider ? MEETING_PROVIDER_NAME[row.meetingProvider] : null;
  const target = state.phase === 'live' ? state.untilEnd : state.phase === 'ended' ? null : state.untilStart;
  const label =
    state.phase === 'live' ? (target !== null ? live.endsIn : null) : state.phase === 'ended' ? null : session ? live.startsIn : live.startsInExam;
  const value = target !== null ? parts(target) : null;
  const units = value
    ? ([
        ['d', m.sale.units.d],
        ['h', m.sale.units.h],
        ['m', m.sale.units.m],
        ['s', m.sale.units.s],
      ] as const).filter(([key]) => key !== 'd' || value.d > 0)
    : [];

  return (
    <div className="sc-live" data-phase={state.phase} data-kind={row.kind}>
      <div className="sc-live__head">
        <span className="sc-live__status">
          {state.phase === 'live' ? <i className="sc-live__pulse" aria-hidden="true" /> : null}
          {state.phase === 'live' ? live.liveNow : state.phase === 'ended' ? live.ended : label}
        </span>
        <span className="sc-live__clock" suppressHydrationWarning>
          <small>{live.clock}</small>
          <b>{clock.format(now)}</b>
        </span>
      </div>

      {value ? (
        <div className="sc-countdown" role="timer" aria-live="off">
          {state.phase === 'live' && label ? <span className="sc-countdown__label">{label}</span> : null}
          <span className="sc-countdown__units">
            {units.map(([key, unit]) => (
              <span key={key} className="sc-countdown__unit" data-unit={key}>
                <b suppressHydrationWarning>{String(value[key]).padStart(2, '0')}</b>
                <small>{unit}</small>
              </span>
            ))}
          </span>
        </div>
      ) : null}

      {state.phase === 'live' && state.progress !== null ? (
        <div className="sc-live__bar" role="progressbar" aria-label={live.progress} aria-valuenow={Math.round(state.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ inlineSize: `${(state.progress * 100).toFixed(1)}%` }} />
        </div>
      ) : null}

      {session && row.url && state.phase !== 'ended' ? (
        <p className="sc-live__hint">
          {state.phase === 'later' ? live.joinOpens : live.joinOpen}
          {provider ? <span className="sc-live__provider">{live.via(provider)}</span> : null}
        </p>
      ) : null}
    </div>
  );
}

export function SessionJoin({ row, className }: { row: LiveRow; className: string }) {
  const { m } = useI18n();
  const now = useServerClock(row.serverNow, 15_000);
  if (row.kind !== 'SESSION' || row.cancelled) return null;
  const { phase } = sessionState(row.startsAt, row.endsAt, now);
  if (phase !== 'soon' && phase !== 'live') return null;
  if (row.mode === 'IN_PERSON' && row.id) return <ScanCheckIn attendance={row.attendance ?? null} className={className} />;
  if (!row.url) return null;
  const provider = row.meetingProvider ? MEETING_PROVIDER_NAME[row.meetingProvider] : null;
  return (
    <>
      <a href={row.url} target="_blank" rel="noopener noreferrer" className={className} data-live={phase === 'live' || undefined}>
        {provider ? m.schedule.live.joinVia(provider) : m.schedule.join}
      </a>
      {row.mode === 'ONLINE' && row.id ? <OnlineCheckIn session={row.id} attendance={row.attendance ?? null} className={className} /> : null}
    </>
  );
}
