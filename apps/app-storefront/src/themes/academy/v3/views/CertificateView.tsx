import Link from 'next/link';
import type { CertificateViewProps } from '@/views';

export function CertificateView({ certificate, en, dir, lang, name, issued, t }: CertificateViewProps) {
  return (
    <div className="acd-certpage">
      <div className="acd-container acd-certpage__inner">
        <nav className="acd-cert__switch" aria-label={t.switchLabel} dir="rtl">
          <Link href="?lang=ar" aria-current={!en ? 'page' : undefined} replace>
            النسخة العربية
          </Link>
          <Link href="?lang=en" aria-current={en ? 'page' : undefined} replace>
            English version
          </Link>
        </nav>

        <article className="acd-cert" dir={dir} lang={lang}>
          <Guilloche />
          <div className="acd-cert__head">
            <span className="acd-cert__issuer">{certificate.platformName}</span>
            <h1 className="acd-cert__kind">{t.title}</h1>
          </div>
          <div className="acd-cert__mid">
            <p className="acd-cert__lead">{t.lead}</p>
            <p className="acd-cert__name">{name}</p>
            <span className="acd-cert__rule" aria-hidden="true" />
            <p className="acd-cert__lead">{t.forCompleting}</p>
            <p className="acd-cert__course">{certificate.courseTitle}</p>
          </div>
          <div className="acd-cert__foot">
            <div>
              <span>{t.issuedOn}</span>
              <b>{issued}</b>
            </div>
            <Seal name={certificate.platformName} />
            <div>
              <span>{t.code}</span>
              <b dir="ltr">{certificate.code}</b>
            </div>
          </div>
        </article>

        <p className="acd-cert__verify" dir={dir} lang={lang}>
          {t.verify}
        </p>
      </div>
    </div>
  );
}

function Guilloche() {
  const W = 1414;
  const H = 1000;
  const m = 46;
  const waves = Array.from({ length: 6 }, (_, j) => {
    const amp = 9 + j * 1.2;
    const ph = j * 0.9;
    let top = '';
    let bottom = '';
    for (let x = m; x <= W - m; x += 8) {
      const s = Math.sin(x / 18 + ph) * amp;
      top += `${x === m ? 'M' : 'L'}${x} ${(m + 14 + s).toFixed(1)}`;
      bottom += `${x === m ? 'M' : 'L'}${x} ${(H - m - 14 + s).toFixed(1)}`;
    }
    return [top, bottom];
  }).flat();

  return (
    <svg className="acd-cert__guil" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {waves.map((d, i) => (
        <path key={i} d={d} />
      ))}
      {Array.from({ length: 16 }, (_, r) => (
        <g key={r}>
          <ellipse cx={W - 120} cy={130} rx={150 - r * 2} ry={60 + r * 4} transform={`rotate(${r * 11} ${W - 120} 130)`} />
          <ellipse cx={120} cy={H - 130} rx={150 - r * 2} ry={60 + r * 4} transform={`rotate(${r * 11} 120 ${H - 130})`} />
        </g>
      ))}
    </svg>
  );
}

function Seal({ name }: { name: string }) {
  return (
    <svg className="acd-cert__seal" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id="acd-seal-path" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
      </defs>
      <circle cx="60" cy="60" r="56" className="acd-cert__seal-ring" />
      <circle cx="60" cy="60" r="51" className="acd-cert__seal-dots" />
      <text className="acd-cert__seal-text">
        <textPath href="#acd-seal-path">{`${name} • ${name} • `}</textPath>
      </text>
      <circle cx="60" cy="60" r="30" className="acd-cert__seal-core" />
      <path d="M46 61l9 9 19-20" className="acd-cert__seal-check" />
    </svg>
  );
}
