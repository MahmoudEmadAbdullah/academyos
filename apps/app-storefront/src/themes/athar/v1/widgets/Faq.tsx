import type { WidgetProps } from '@/types/theme';
import { Marked, Section } from './_shared';

interface FaqSettings {
  title?: string;
  subtitle?: string;
  background?: string;
}

interface FaqBlock {
  question?: string;
  answer?: string;
}

export function Faq({ settings, blocks }: WidgetProps<FaqSettings>) {
  const items = blocks.filter((block) => (block.settings as FaqBlock).question);
  if (!items.length) return null;

  return (
    <Section background={settings.background}>
      <div className="atr-faq">
        {(settings.title || settings.subtitle) && (
          <header className="atr-faq__side">
            {settings.title && (
              <h2 className="atr-heading__title">
                <Marked text={settings.title} />
              </h2>
            )}
            {settings.subtitle && <p className="atr-heading__subtitle">{settings.subtitle}</p>}
          </header>
        )}
        <div className="atr-faq__list">
          {items.map((block, index) => {
            const item = block.settings as FaqBlock;
            return (
              <details key={block.id} data-academyos-block={block.id} className="atr-faq__item" open={index === 0}>
                <summary className="atr-faq__q">
                  {item.question}
                  <i aria-hidden="true" />
                </summary>
                {item.answer && <p className="atr-faq__a">{item.answer}</p>}
              </details>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
