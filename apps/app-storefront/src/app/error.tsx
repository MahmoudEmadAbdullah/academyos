'use client';

import { useSyncExternalStore } from 'react';
import { LOCALE_COOKIE, directionOf, getMessages, splitLocalePrefix } from '@/lib/i18n';

const subscribe = () => () => {};

const clientLocale = (): string =>
  splitLocalePrefix(location.pathname).locale ??
  (document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=(ar|en)`))?.[1] || 'ar');

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const locale = useSyncExternalStore(subscribe, clientLocale, () => 'ar');
  const m = getMessages(locale);
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body>
        <main
          style={{
            minHeight: '70vh',
            display: 'grid',
            placeContent: 'center',
            gap: 16,
            textAlign: 'center',
            padding: 24,
          }}
        >
          <h1 style={{ fontSize: 28 }}>{m.system.errorTitle}</h1>
          <p style={{ color: 'var(--color-muted)' }}>{m.system.errorText}</p>
          <button
            type="button"
            onClick={reset}
            style={{
              justifySelf: 'center',
              padding: '10px 22px',
              borderRadius: 8,
              border: 0,
              background: 'var(--color-primary)',
              color: '#fff',
              cursor: 'pointer',
              font: 'inherit',
            }}
          >
            {m.system.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
