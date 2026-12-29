'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { checkInAction, checkInOnlineAction } from '@/app/account/schedule/actions';
import type { AttendCard, AttendanceStatus, StudentAttendance } from '@/lib/attendance-types';
import { useI18n } from '@/lib/i18n/client';
import type { AttendanceStatus as AttendanceStatusEnum, EnumValue } from '@academyos/enums';

type Messages = ReturnType<typeof useI18n>['m'];

const doneText = (m: Messages, row: StudentAttendance): string => {
  const status = row.status as AttendanceStatus;
  if (status === 'LATE') return m.schedule.attend.late(row.lateMinutes);
  return m.schedule.attend.done[status];
};

export function AttendPanel({ attend, buttonClass }: { attend: AttendCard | null; buttonClass: string }) {
  const { m } = useI18n();
  const [result, setResult] = useState<StudentAttendance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!attend) return null;

  const row = result ?? attend.attendance;
  const recorded = Boolean(row && !row.rejection && (result || row.already));
  const state = attend.failed || !row ? 'error' : row.rejection ? 'rejected' : recorded ? (row.status === 'ABSENT' ? 'rejected' : 'done') : 'ready';

  return (
    <section className="sc-attend" data-state={state} aria-live="polite">
      <h2 className="sc-attend__title">{m.schedule.attend.title}</h2>
      {row?.title ? (
        <p className="sc-attend__session">
          <b>{row.title}</b>
          {[row.courseTitle, attend.when, row.place].filter(Boolean).map((part) => (
            <span key={part}>{part}</span>
          ))}
        </p>
      ) : null}

      {attend.failed || !row ? (
        <p className="sc-attend__note">{m.errors.network}</p>
      ) : row.rejection ? (
        <p className="sc-attend__note">{m.schedule.attend.reject[row.rejection]}</p>
      ) : recorded ? (
        <p className="sc-attend__note">
          {row.already && !result ? `${m.schedule.attend.already} ` : ''}
          {doneText(m, row)}
        </p>
      ) : (
        <>
          {row.status === 'LATE' ? <p className="sc-attend__note">{m.schedule.attend.willBeLate(row.lateMinutes)}</p> : null}
          <button
            type="button"
            className={buttonClass}
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const response = await checkInAction(attend.code);
                if (response.ok) setResult(response.attendance);
                else setError(response.error);
              })
            }
          >
            {pending ? m.schedule.attend.confirming : m.schedule.attend.confirm}
          </button>
        </>
      )}
      {error ? <p className="sc-attend__note" role="alert">{error}</p> : null}
    </section>
  );
}

export function OnlineCheckIn({
  session,
  attendance,
  className,
}: {
  session: string;
  attendance: EnumValue<typeof AttendanceStatusEnum> | null;
  className: string;
}) {
  const { m } = useI18n();
  const [status, setStatus] = useState<StudentAttendance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const known = status?.status ?? (attendance ? (attendance.toUpperCase() as AttendanceStatus) : null);

  if (known) {
    return (
      <span className="sc-attend__mark" data-status={known.toLowerCase()}>
        {m.schedule.attend.status[known]}
      </span>
    );
  }
  return (
    <>
      <button
        type="button"
        className={className}
        data-variant="check-in"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const response = await checkInOnlineAction(session);
            if (!response.ok) setError(response.error);
            else if (response.attendance.rejection) setError(m.schedule.attend.reject[response.attendance.rejection]);
            else setStatus(response.attendance);
          })
        }
      >
        {pending ? m.schedule.attend.confirming : m.schedule.attend.online}
      </button>
      {error ? (
        <span className="sc-attend__mark" role="alert">
          {error}
        </span>
      ) : null}
    </>
  );
}

type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> };
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> };

const codeFromScan = (value: string): string | null => {
  const match = /\/attend\/([^/?#\s]+)/.exec(value);
  return match ? decodeURIComponent(match[1]) : null;
};

export function ScanCheckIn({
  attendance,
  className,
}: {
  attendance: EnumValue<typeof AttendanceStatusEnum> | null;
  className: string;
}) {
  const { m } = useI18n();
  const t = m.schedule.attend.scan;
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<StudentAttendance | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const known = result && !result.rejection ? result.status : attendance ? (attendance.toUpperCase() as AttendanceStatus) : null;

  if (known) {
    return (
      <span className="sc-attend__mark" data-status={known.toLowerCase()}>
        {m.schedule.attend.status[known]}
      </span>
    );
  }
  return (
    <>
      <button type="button" className={className} data-variant="check-in" onClick={() => (setMessage(null), setOpen(true))}>
        {t.button}
      </button>
      {message ? (
        <span className="sc-attend__mark" role="alert">
          {message}
        </span>
      ) : null}
      {open ? (
        <Scanner
          onClose={() => setOpen(false)}
          onResult={(row, error) => {
            setOpen(false);
            if (error) setMessage(error);
            else if (row?.rejection) setMessage(m.schedule.attend.reject[row.rejection]);
            else if (row) {
              setResult(row);
              setMessage(null);
            }
          }}
        />
      ) : null}
    </>
  );
}

function Scanner({ onClose, onResult }: { onClose: () => void; onResult: (row: StudentAttendance | null, error: string | null) => void }) {
  const { m } = useI18n();
  const t = m.schedule.attend.scan;
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<'starting' | 'scanning' | 'sending' | 'manual'>('starting');
  const [hint, setHint] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    const run = async () => {
      const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      const formats = Native ? await Native.getSupportedFormats().catch(() => [] as string[]) : [];
      if (!Native || !formats.includes('qr_code') || !navigator.mediaDevices?.getUserMedia) {
        setStage('manual');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      } catch {
        setHint(t.denied);
        setStage('manual');
        return;
      }
      if (stopped || !video.current) return stream.getTracks().forEach((track) => track.stop());
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      setStage('scanning');
      const detector = new Native({ formats: ['qr_code'] });
      const tick = async () => {
        if (stopped || done.current || !video.current) return;
        const found = await detector.detect(video.current).catch(() => []);
        const code = found.map((row) => codeFromScan(row.rawValue)).find(Boolean);
        if (code) {
          done.current = true;
          setStage('sending');
          const response = await checkInAction(code);
          onResult(response.ok ? response.attendance : null, response.ok ? null : response.error);
          return;
        }
        if (found.length) setHint(t.notAttendance);
        timer = window.setTimeout(tick, 250);
      };
      void tick();
    };
    void run();
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="sc-scan" role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="sc-scan__box">
        <div className="sc-scan__head">
          <b>{t.title}</b>
          <button type="button" className="sc-scan__close" onClick={onClose} aria-label={t.close}>
            ×
          </button>
        </div>
        {stage === 'manual' ? (
          <div className="sc-scan__manual">
            {hint ? <p role="alert">{hint}</p> : null}
            <p>{t.manual}</p>
          </div>
        ) : (
          <>
            <div className="sc-scan__view">
              <video ref={video} muted playsInline aria-hidden="true" />
              <span className="sc-scan__frame" aria-hidden="true" />
            </div>
            <p className="sc-scan__hint" aria-live="polite">
              {stage === 'sending' ? m.schedule.attend.confirming : stage === 'starting' ? t.starting : (hint ?? t.aim)}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
