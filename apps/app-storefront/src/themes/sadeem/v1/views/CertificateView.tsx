import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Constellation, Seal } from '../widgets/_art';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="sdm-container sdm-certpage">
      <nav className="sdm-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="sdm-cert" dir={dir} lang={lang}>
        <p className="sdm-cert__issuer">{certificate.platformName}</p>
        <h1 className="sdm-cert__title">{t.title}</h1>

        <p className="sdm-cert__lead">{t.lead}</p>
        <p className="sdm-cert__name">{name}</p>
        <p className="sdm-cert__lead">{t.forCompleting}</p>
        <p className="sdm-cert__course">{certificate.courseTitle}</p>

        <div className="sdm-cert__foot">
          <div>
            <span>{t.issuedOn}</span>
            <b>{issued}</b>
          </div>
          <Seal size={64} />
          <Constellation total={9} done={9} height={54} className="sdm-cert__stars" />
          <div>
            <span>{t.code}</span>
            <b dir="ltr">{certificate.code}</b>
          </div>
        </div>
      </article>

      <p className="sdm-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
