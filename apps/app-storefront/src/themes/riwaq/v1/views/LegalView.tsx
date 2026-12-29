import type { LegalViewProps } from '@/views';
import { LegalBlocks } from '@/views/legal/LegalParts';
import { Eyebrow, Marked } from '../widgets/_shared';

export function LegalView({ m, page }: LegalViewProps) {
  return (
    <div className="rwq-legal">
      <header className="rwq-legal__top">
        <div className="rwq-ctop__paper" aria-hidden="true" />
        <div className="rwq-glow rwq-legal__glow" aria-hidden="true" />
        <div className="rwq-container rwq-legal__head">
          <Eyebrow>{page.title}</Eyebrow>
          <h1>
            <Marked text={page.headline} />
          </h1>
          {page.lead && <p className="rwq-legal__lead">{page.lead}</p>}
          <p className="rwq-legal__updated">{page.updated}</p>
        </div>
      </header>

      <div className="rwq-container rwq-legal__body">
        {page.sections.length > 1 && (
          <nav className="rwq-legal__toc" aria-label={m.legal.contents}>
            <p className="rwq-legal__toc-title">{m.legal.contents}</p>
            <ol>
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.anchor}`}>
                    <span className="rwq-legal__toc-num">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="rwq-legal__sheet">
          {page.sections.map((section) => (
            <section key={section.id} id={section.anchor} className="rwq-legal__section">
              <h2>
                <span className="rwq-legal__num" aria-hidden="true">
                  {section.number}
                </span>
                <span>{section.title}</span>
              </h2>
              <LegalBlocks blocks={section.blocks} className="rwq-legal__text" />
            </section>
          ))}
          <a href="#" className="rwq-legal__top-link">
            {m.legal.backToTop}
          </a>
        </article>
      </div>
    </div>
  );
}
