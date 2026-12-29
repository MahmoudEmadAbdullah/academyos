import { directionOf, getMessages } from '@/lib/i18n';
import { requestedLocale } from '@/lib/i18n/request-locale';

export default async function NotFound() {
  const locale = (await requestedLocale()) ?? 'ar';
  const m = getMessages(locale);
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body>
        <main
          style={{
            minHeight: '70vh',
            display: 'grid',
            placeContent: 'center',
            gap: 12,
            textAlign: 'center',
            padding: 24,
          }}
        >
          <h1 style={{ fontSize: 28 }}>{m.system.notFoundTitle}</h1>
          <p style={{ color: 'var(--color-muted)' }}>
            {m.system.notFoundText}
          </p>
        </main>
      </body>
    </html>
  );
}
