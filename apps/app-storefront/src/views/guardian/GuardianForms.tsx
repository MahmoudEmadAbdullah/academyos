'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { completeGuardianLogin, requestGuardianLink, setGuardianReportEmail, startGuardianLogin } from '@/app/guardian/actions';
import { useI18n } from '@/lib/i18n/client';

export function GuardianLogin({ buttonClass, ghostClass }: { buttonClass: string; ghostClass: string }) {
  const { m } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [otpId, setOtpId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="sc-gdn__form"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        start(async () => {
          if (!otpId) {
            const result = await startGuardianLogin(email);
            if (result.ok && result.otpId) setOtpId(result.otpId);
            else if (!result.ok) setError(result.error);
            return;
          }
          const result = await completeGuardianLogin(otpId, code);
          if (result.ok) router.refresh();
          else setError(result.error);
        });
      }}
    >
      <h2 className="sc-gdn__title">{m.guardian.loginTitle}</h2>
      <p className="sc-gdn__muted">{otpId ? m.guardian.codeSent(email) : m.guardian.loginLead}</p>
      {otpId ? (
        <label className="sc-gdn__field">
          <span>{m.guardian.code}</span>
          <input inputMode="numeric" autoComplete="one-time-code" dir="ltr" required maxLength={8} value={code} onChange={(event) => setCode(event.target.value)} />
        </label>
      ) : (
        <label className="sc-gdn__field">
          <span>{m.guardian.email}</span>
          <input type="email" dir="ltr" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
      )}
      {error ? <p className="sc-gdn__error" role="alert">{error}</p> : null}
      <div className="sc-gdn__actions">
        <button type="submit" className={buttonClass} disabled={pending}>
          {pending ? m.guardian.working : otpId ? m.guardian.verify : m.guardian.sendCode}
        </button>
        {otpId ? (
          <button type="button" className={ghostClass} onClick={() => (setOtpId(null), setCode(''))}>
            {m.guardian.changeEmail}
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function GuardianRequestForm({ buttonClass }: { buttonClass: string }) {
  const { m } = useI18n();
  const router = useRouter();
  const [studentCode, setStudentCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="sc-gdn__form"
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => {
          const result = await requestGuardianLink({ studentCode, name, phone });
          setNote(result.ok ? { ok: true, text: result.message ?? '' } : { ok: false, text: result.error });
          if (result.ok) {
            setStudentCode('');
            router.refresh();
          }
        });
      }}
    >
      <h2 className="sc-gdn__title">{m.guardian.requestTitle}</h2>
      <p className="sc-gdn__muted">{m.guardian.requestLead}</p>
      <div className="sc-gdn__grid">
        <label className="sc-gdn__field">
          <span>{m.guardian.studentCode}</span>
          <input inputMode="numeric" dir="ltr" required maxLength={12} value={studentCode} onChange={(event) => setStudentCode(event.target.value)} />
        </label>
        <label className="sc-gdn__field">
          <span>{m.guardian.yourName}</span>
          <input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="sc-gdn__field">
          <span>{m.guardian.yourPhone}</span>
          <input type="tel" dir="ltr" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} />
        </label>
      </div>
      {note ? (
        <p className={note.ok ? 'sc-gdn__ok' : 'sc-gdn__error'} role="status">
          {note.text}
        </p>
      ) : null}
      <div className="sc-gdn__actions">
        <button type="submit" className={buttonClass} disabled={pending || !studentCode.trim()}>
          {pending ? m.guardian.working : m.guardian.sendRequest}
        </button>
      </div>
    </form>
  );
}

export function GuardianEmailToggle({ muted }: { muted: boolean }) {
  const { m } = useI18n();
  const router = useRouter();
  const [value, setValue] = useState(!muted);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="sc-gdn__toggle">
      <label>
        <input
          type="checkbox"
          checked={value}
          disabled={pending}
          onChange={(event) => {
            const next = event.target.checked;
            setValue(next);
            setError(null);
            start(async () => {
              const result = await setGuardianReportEmail(!next);
              if (!result.ok) {
                setValue(!next);
                setError(result.error);
              } else router.refresh();
            });
          }}
        />
        <span>{m.guardian.report.email}</span>
      </label>
      {error ? <p className="sc-gdn__error" role="alert">{error}</p> : null}
    </div>
  );
}
