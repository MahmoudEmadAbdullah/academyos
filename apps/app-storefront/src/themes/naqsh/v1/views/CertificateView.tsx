import Link from 'next/link';
import type { CertificateViewProps } from '@/views';
import { Seal } from '../widgets/_art';
import { Portal } from '../widgets/_art';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="nqs-container nqs-certpage">
      <nav className="nqs-cert__switch" aria-label={t.switchLabel} dir="rtl">
        <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
          النسخة العربية
        </Link>
        <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
          English version
        </Link>
      </nav>

      <article className="nqs-cert" dir={dir} lang={lang}>
        <span className="nqd-cert__corner nqd-cert__corner--a" aria-hidden="true">
          <Portal w={400} h={400} seed={31} rings={7} rx={0.46} ry={0.46} core={0.14} wobble={0.09} />
        </span>
        <span className="nqd-cert__corner nqd-cert__corner--b" aria-hidden="true">
          <Portal w={400} h={400} seed={74} rings={7} rx={0.46} ry={0.46} core={0.14} wobble={0.09} />
        </span>
        <p className="nqs-cert__issuer">{certificate.platformName}</p>
        <h1 className="nqs-cert__title">{t.title}</h1>

        <p className="nqs-cert__lead">{t.lead}</p>
        <p className="nqs-cert__name">{name}</p>
        <p className="nqs-cert__lead">{t.forCompleting}</p>
        <p className="nqs-cert__course">{certificate.courseTitle}</p>

        <div className="nqs-cert__foot">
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

      <p className="nqs-cert__verify" dir={dir} lang={lang}>
        {t.verify}
      </p>
    </div>
  );
}
