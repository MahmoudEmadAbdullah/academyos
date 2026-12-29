import type { WidgetProps } from '@/types/theme';
import { Icon } from './_icons';
import { Eyebrow, Marked, Section } from './_shared';

interface FaqSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
}

interface FaqBlock {
  question?: string;
  answer?: string;
}

export function Faq({ settings, blocks }: WidgetProps<FaqSettings>) {
  const items = blocks.filter((block) => (block.settings as FaqBlock).question);
  if (!items.length) return null;
  const hasHeading = Boolean(settings.title || settings.subtitle || settings.eyebrow);

  return (
    <Section background={settings.background}>
      <div className={hasHeading ? 'rwq-faq' : 'rwq-faq rwq-faq--solo'}>
        {hasHeading && (
          <header className="rwq-faq__head">
            {settings.eyebrow && <Eyebrow>{settings.eyebrow}</Eyebrow>}
            {settings.title && (
              <h2 className="rwq-heading__title">
                <Marked text={settings.title} />
              </h2>
            )}
            {settings.subtitle && <p className="rwq-heading__subtitle">{settings.subtitle}</p>}
          </header>
        )}

        <div className="rwq-faq__list">
          {items.map((block, index) => {
            const item = block.settings as FaqBlock;
            return (
              <details key={block.id} data-academyos-block={block.id} className="rwq-faq__item" open={index === 0}>
                <summary>
                  {item.question}
                  <span className="rwq-faq__pm" aria-hidden="true">
                    <Icon name="plus" size={15} />
                  </span>
                </summary>
                {item.answer && <p>{item.answer}</p>}
              </details>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
