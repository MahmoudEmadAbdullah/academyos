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
      <div className="adw-faq">
        {(settings.title || settings.subtitle) && (
          <header className="adw-faq__side">
            {settings.title && (
              <h2 className="adw-heading__title">
                <Marked text={settings.title} />
              </h2>
            )}
            {settings.subtitle && <p className="adw-heading__subtitle">{settings.subtitle}</p>}
          </header>
        )}
        <div className="adw-faq__list">
          {items.map((block, index) => {
            const item = block.settings as FaqBlock;
            return (
              <details key={block.id} data-academyos-block={block.id} className="adw-faq__item" open={index === 0}>
                <summary className="adw-faq__q">
                  {item.question}
                  <i aria-hidden="true" />
                </summary>
                {item.answer && <p className="adw-faq__a">{item.answer}</p>}
              </details>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
