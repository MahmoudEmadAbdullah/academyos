import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Seal } from '../widgets/_art';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="atr-container atr-certpage">
      <nav className="atr-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="atr-cert" dir={dir} lang={lang}>
        <p className="atr-cert__issuer">{certificate.platformName}</p>
        <h1 className="atr-cert__title">{t.title}</h1>

        <p className="atr-cert__lead">{t.lead}</p>
        <p className="atr-cert__name">{name}</p>
        <p className="atr-cert__lead">{t.forCompleting}</p>
        <p className="atr-cert__course">{certificate.courseTitle}</p>

        <div className="atr-cert__foot">
          <div>
            <span>{t.issuedOn}</span>
            <b>{issued}</b>
          </div>
          <Seal size={64} />
          <div>
            <span>{t.code}</span>
            <b dir="ltr">{certificate.code}</b>
          </div>
        </div>
      </article>

      <p className="atr-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
