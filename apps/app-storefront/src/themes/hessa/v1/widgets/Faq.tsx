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
      <div className="hsa-faq">
        {(settings.title || settings.subtitle) && (
          <header className="hsa-faq__side">
            {settings.title && (
              <h2 className="hsa-heading__title">
                <Marked text={settings.title} />
              </h2>
            )}
            {settings.subtitle && <p className="hsa-heading__subtitle">{settings.subtitle}</p>}
          </header>
        )}
        <div className="hsa-faq__list">
          {items.map((block, index) => {
            const item = block.settings as FaqBlock;
            return (
              <details key={block.id} data-academyos-block={block.id} className="hsa-faq__item" open={index === 0}>
                <summary className="hsa-faq__q">
                  {item.question}
                  <i aria-hidden="true" />
                </summary>
                {item.answer && <p className="hsa-faq__a">{item.answer}</p>}
              </details>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
