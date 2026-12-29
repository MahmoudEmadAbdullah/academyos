import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Mark, Ribbon, Seal } from '../widgets/_art';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="mtn-container mtn-certpage">
      <nav className="mtn-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="mtn-cert" dir={dir} lang={lang}>
        <Ribbon className="mtd-cert__ribbon" />
        <p className="mtn-cert__issuer">
          <Mark />
          {certificate.platformName}
        </p>
        <h1 className="mtn-cert__title">{t.title}</h1>

        <p className="mtn-cert__lead">{t.lead}</p>
        <p className="mtn-cert__name">{name}</p>
        <p className="mtn-cert__lead">{t.forCompleting}</p>
        <p className="mtn-cert__course">{certificate.courseTitle}</p>

        <div className="mtn-cert__foot">
          <div>
            <span>{t.issuedOn}</span>
            <b>{issued}</b>
          </div>
          <Seal big="§" small={certificate.platformName} size={110} className="mtd-cert__seal" />
          <div>
            <span>{t.code}</span>
            <b dir="ltr">{certificate.code}</b>
          </div>
        </div>
      </article>

      <p className="mtn-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
