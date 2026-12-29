'use client';

import { useI18n } from '@/lib/i18n/client';
import { errorText } from '@/lib/i18n';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function ClaimCertificate({
  courseSlug,
  issuedCode,
  defaultNameAr,
}: {
  courseSlug: string;
  issuedCode: string | null;
  defaultNameAr: string;
}) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const [open, setOpen] = useState(!issuedCode);
  const [nameAr, setNameAr] = useState(defaultNameAr);
  const [nameEn, setNameEn] = useState('');
  const [state, setState] = useState<'idle' | 'saving'>('idle');
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('saving');
    setError(null);

    try {
      const response = await fetch('/api/certificate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ course: courseSlug, nameAr, nameEn }),
      });
      const result = (await response.json()) as { code?: string; error?: string; errorCode?: string };
      if (!response.ok || !result.code) throw new Error(errorText(m, locale, { code: result.errorCode, message: result.error }));

      setOpen(false);
      router.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : m.common.errorGeneric);
    } finally {
      setState('idle');
    }
  };

  return (
    <section className="sc-claim">
      {issuedCode ? (
        <p className="sc-claim__ready">
          <Link href={`/certificates/${issuedCode}`} className="sc-button">
            {m.course.viewCertificate}
          </Link>
          <button type="button" className="sc-claim__edit" onClick={() => setOpen((was) => !was)}>
            {open ? m.common.cancel : m.course.editName}
          </button>
        </p>
      ) : (
        <p className="sc-claim__title">{m.course.claimTitle}</p>
      )}

      {open ? (
        <form className="sc-claim__form" onSubmit={submit}>
          <p className="sc-claim__hint">
            {m.course.claimHint}
          </p>

          <label htmlFor="cert-name-ar">{m.course.nameAr}</label>
          <input
            id="cert-name-ar"
            name="nameAr"
            value={nameAr}
            onChange={(event) => setNameAr(event.target.value)}
            maxLength={80}
            required
            dir="rtl"
          />

          <label htmlFor="cert-name-en">{m.course.nameEn}</label>
          <input
            id="cert-name-en"
            name="nameEn"
            value={nameEn}
            onChange={(event) => setNameEn(event.target.value)}
            maxLength={80}
            required
            dir="ltr"
          />

          <button type="submit" className="sc-button" disabled={state === 'saving'}>
            {state === 'saving' ? m.course.saving : issuedCode ? m.course.saveName : m.course.claim}
          </button>

          {error ? (
            <p className="sc-claim__error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
