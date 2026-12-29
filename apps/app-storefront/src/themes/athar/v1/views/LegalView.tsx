import type { LegalViewProps } from '@/views';
import { LegalBlocks } from '@/views/legal/LegalParts';
import { Eyebrow, Marked } from '../widgets/_shared';

export function LegalView({ m, page }: LegalViewProps) {
  return (
    <div className="atr-legal">
      <header className="atr-me__hero atr-legal__hero">
        <div className="atr-container">
          <Eyebrow>{page.title}</Eyebrow>
          <h1 className="atr-page-title atr-legal__title">
            <Marked text={page.headline} />
          </h1>
          {page.lead && <p className="atr-page-lead atr-legal__lead">{page.lead}</p>}
          <p className="atr-legal__updated">{page.updated}</p>
        </div>
      </header>

      <div className="atr-container atr-legal__body">
        {page.sections.length > 1 && (
          <nav className="atr-legal__toc" aria-label={m.legal.contents}>
            <p className="atr-legal__toc-title">{m.legal.contents}</p>
            <ol>
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.anchor}`}>
                    <span className="atr-legal__toc-num">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="atr-legal__doc">
          {page.sections.map((section) => (
            <section key={section.id} id={section.anchor} className="atr-legal__section">
              <span className="atr-legal__num" aria-hidden="true">
                {section.number}
              </span>
              <div>
                <h2>{section.title}</h2>
                <LegalBlocks blocks={section.blocks} className="atr-legal__text" />
              </div>
            </section>
          ))}
          <a href="#" className="atr-legal__top-link">
            {m.legal.backToTop}
          </a>
        </article>
      </div>
    </div>
  );
}
