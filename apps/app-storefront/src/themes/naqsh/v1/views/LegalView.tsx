import type { LegalViewProps } from '@/views';
import { LegalBlocks } from '@/views/legal/LegalParts';
import { Eyebrow, Marked } from '../widgets/_shared';

export function LegalView({ m, page }: LegalViewProps) {
  return (
    <div className="nqs-legal">
      <header className="nqs-me__hero nqs-legal__hero">
        <div className="nqs-container">
          <Eyebrow>{page.title}</Eyebrow>
          <h1 className="nqs-page-title nqs-legal__title">
            <Marked text={page.headline} />
          </h1>
          {page.lead && <p className="nqs-page-lead nqs-legal__lead">{page.lead}</p>}
          <p className="nqs-legal__updated">{page.updated}</p>
        </div>
      </header>

      <div className="nqs-container nqs-legal__body">
        {page.sections.length > 1 && (
          <nav className="nqs-legal__toc" aria-label={m.legal.contents}>
            <p className="nqs-legal__toc-title">{m.legal.contents}</p>
            <ol>
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.anchor}`}>
                    <span className="nqs-legal__toc-num">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="nqs-legal__doc">
          {page.sections.map((section) => (
            <section key={section.id} id={section.anchor} className="nqs-legal__section">
              <span className="nqs-legal__num" aria-hidden="true">
                {section.number}
              </span>
              <div>
                <h2>{section.title}</h2>
                <LegalBlocks blocks={section.blocks} className="nqs-legal__text" />
              </div>
            </section>
          ))}
          <a href="#" className="nqs-legal__top-link">
            {m.legal.backToTop}
          </a>
        </article>
      </div>
    </div>
  );
}
