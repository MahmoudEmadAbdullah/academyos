import { directionOf, getMessages } from '@/lib/i18n';
import { requestedLocale } from '@/lib/i18n/request-locale';
export async function PreviewExpired() {
  const locale = (await requestedLocale()) ?? 'ar';
  const m = getMessages(locale);
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: '#f5f8f8',
          color: '#14232b',
          fontFamily: 'var(--font-plex-arabic), var(--font-plex-arabic-latin), system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '32ch' }}>
          <h1 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>{m.system.previewExpiredTitle}</h1>
          <p style={{ margin: 0, color: '#5b6f78', lineHeight: 1.7 }}>
            {m.system.previewExpiredText}
          </p>
        </div>
      </body>
    </html>
  );
}
