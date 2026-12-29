import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Mark, Seal } from '../widgets/_art';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="hsa-container hsa-certpage">
      <nav className="hsa-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="hsa-cert" dir={dir} lang={lang}>
        <span className="hsd-cert__band" aria-hidden="true" />
        <p className="hsa-cert__issuer">
          <Mark />
          {certificate.platformName}
        </p>
        <h1 className="hsa-cert__title">{t.title}</h1>

        <p className="hsa-cert__lead">{t.lead}</p>
        <p className="hsa-cert__name">{name}</p>
        <p className="hsa-cert__lead">{t.forCompleting}</p>
        <p className="hsa-cert__course">{certificate.courseTitle}</p>

        <div className="hsa-cert__foot">
          <div>
            <span>{t.issuedOn}</span>
            <b>{issued}</b>
          </div>
          <Seal big={<Mark />} tone="p" rotate={-10} size={130} className="hsd-cert__seal" />
          <div>
            <span>{t.code}</span>
            <b dir="ltr">{certificate.code}</b>
          </div>
        </div>
      </article>

      <p className="hsa-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
