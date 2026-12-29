import type { LegalViewProps } from '@/views';
import { LegalBlocks } from '@/views/legal/LegalParts';
import { Eyebrow, Marked } from '../widgets/_shared';

export function LegalView({ m, page }: LegalViewProps) {
  return (
    <div className="mtn-legal">
      <header className="mtn-me__hero mtn-legal__hero">
        <div className="mtn-container">
          <Eyebrow>{page.title}</Eyebrow>
          <h1 className="mtn-page-title mtn-legal__title">
            <Marked text={page.headline} />
          </h1>
          {page.lead && <p className="mtn-page-lead mtn-legal__lead">{page.lead}</p>}
          <p className="mtn-legal__updated">{page.updated}</p>
        </div>
      </header>

      <div className="mtn-container mtn-legal__body">
        {page.sections.length > 1 && (
          <nav className="mtn-legal__toc" aria-label={m.legal.contents}>
            <p className="mtn-legal__toc-title">{m.legal.contents}</p>
            <ol>
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.anchor}`}>
                    <span className="mtn-legal__toc-num">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="mtn-legal__doc">
          {page.sections.map((section) => (
            <section key={section.id} id={section.anchor} className="mtn-legal__section">
              <span className="mtn-legal__num" aria-hidden="true">
                {section.number}
              </span>
              <div>
                <h2>{section.title}</h2>
                <LegalBlocks blocks={section.blocks} className="mtn-legal__text" />
              </div>
            </section>
          ))}
          <a href="#" className="mtn-legal__top-link">
            {m.legal.backToTop}
          </a>
        </article>
      </div>
    </div>
  );
}
