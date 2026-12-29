import type { LegalViewProps } from '@/views';
import { LegalBlocks } from '@/views/legal/LegalParts';
import { Eyebrow, Marked } from '../widgets/_shared';

export function LegalView({ m, page }: LegalViewProps) {
  return (
    <div className="sdm-legal">
      <header className="sdm-me__hero sdm-legal__hero">
        <div className="sdm-container">
          <Eyebrow>{page.title}</Eyebrow>
          <h1 className="sdm-page-title sdm-legal__title">
            <Marked text={page.headline} />
          </h1>
          {page.lead && <p className="sdm-page-lead sdm-legal__lead">{page.lead}</p>}
          <p className="sdm-legal__updated">{page.updated}</p>
        </div>
      </header>

      <div className="sdm-container sdm-legal__body">
        {page.sections.length > 1 && (
          <nav className="sdm-legal__toc" aria-label={m.legal.contents}>
            <p className="sdm-legal__toc-title">{m.legal.contents}</p>
            <ol>
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.anchor}`}>
                    <span className="sdm-legal__toc-num">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="sdm-legal__doc">
          {page.sections.map((section) => (
            <section key={section.id} id={section.anchor} className="sdm-legal__section">
              <span className="sdm-legal__num" aria-hidden="true">
                {section.number}
              </span>
              <div>
                <h2>{section.title}</h2>
                <LegalBlocks blocks={section.blocks} className="sdm-legal__text" />
              </div>
            </section>
          ))}
          <a href="#" className="sdm-legal__top-link">
            {m.legal.backToTop}
          </a>
        </article>
      </div>
    </div>
  );
}
