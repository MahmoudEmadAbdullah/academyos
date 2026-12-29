'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';

export type PassCard = { code: string; version: number; token: string; svg: string; name: string };

const grouped = (card: PassCard) => {
  const rest = card.token.slice(card.code.length);
  return [card.code, rest.slice(0, 2), rest.slice(2, 6), rest.slice(6)].filter(Boolean).join(' ');
};

export function StudentPass({ card }: { card: PassCard }) {
  const { m } = useI18n();
  const t = m.account.pass;
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    let lock: { release: () => Promise<void> } | null = null;
    const wake = (navigator as unknown as { wakeLock?: { request: (kind: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    wake?.request('screen').then((held) => (lock = held)).catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, [open]);

  const show = () => {
    dialog.current?.showModal();
    setOpen(true);
  };

  return (
    <>
      <button type="button" className="sc-pass" onClick={show}>
        <span className="sc-pass__qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: card.svg }} />
        <span className="sc-pass__text">
          <b>{t.title}</b>
          <small>{t.hint}</small>
        </span>
        <span className="sc-pass__open">{t.open}</span>
      </button>

      <dialog ref={dialog} className="sc-pass__sheet" aria-label={t.title} onClose={() => setOpen(false)}>
        <div className="sc-pass__card">
          <span className="sc-pass__label">{t.title}</span>
          <b className="sc-pass__name">{card.name}</b>
          <div className="sc-pass__big" dangerouslySetInnerHTML={{ __html: card.svg }} />
          <span className="sc-pass__codelabel">{t.code}</span>
          <span className="sc-pass__code" dir="ltr">
            {card.code}
          </span>
          <span className="sc-pass__token" dir="ltr">
            {grouped(card)}
          </span>
          {card.version > 0 ? <span className="sc-pass__badge">{t.replacement(card.version + 1)}</span> : null}
          <p className="sc-pass__hint">{t.brightness}</p>
          <form method="dialog">
            <button type="submit" className="sc-pass__close">
              {t.close}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
