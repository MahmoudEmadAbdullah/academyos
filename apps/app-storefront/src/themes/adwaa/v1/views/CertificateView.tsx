import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Seal } from '../widgets/Hero';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="adw-container adw-certpage">
      <nav className="adw-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="adw-cert" dir={dir} lang={lang}>
        <p className="adw-cert__issuer">{certificate.platformName}</p>
        <h1 className="adw-cert__title">{t.title}</h1>

        <p className="adw-cert__lead">{t.lead}</p>
        <p className="adw-cert__name">{name}</p>
        <p className="adw-cert__lead">{t.forCompleting}</p>
        <p className="adw-cert__course">{certificate.courseTitle}</p>

        <div className="adw-cert__foot">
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

      <p className="adw-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
