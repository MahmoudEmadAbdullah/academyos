import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Heading, Section, cx, initial } from './_shared';

interface TestimonialsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  columns?: number;
  background?: string;
}

interface QuoteBlock {
  text?: string;
  name?: string;
  role?: string;
  image?: string;
  featured?: boolean;
}

export function Testimonials({ settings, blocks }: WidgetProps<TestimonialsSettings>) {
  if (!blocks.length) return null;
  const lead = blocks.find((block) => (block.settings as QuoteBlock).featured);
  const ordered = lead ? [lead, ...blocks.filter((block) => block !== lead)] : blocks;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />

      <div
        className={cx('acd-quotes', lead && ordered.length > 1 && 'acd-quotes--lead')}
        style={{ '--cols': Number(settings.columns) || 3 } as React.CSSProperties}
      >
        {ordered.map((block) => {
          const quote = block.settings as QuoteBlock;
          return (
            <figure key={block.id} data-academyos-block={block.id} className={cx('acd-quote', quote.featured && 'acd-quote--featured')}>
              <span className="acd-quote__mark" aria-hidden="true">
                ”
              </span>
              {quote.text && <blockquote>{quote.text}</blockquote>}
              {quote.name && (
                <figcaption className="acd-quote__by">
                  <SafeImage
                    src={quote.image}
                    alt=""
                    width={80}
                    height={80}
                    className="acd-avatar acd-avatar--lg"
                    fallback={
                      <span className="acd-avatar acd-avatar--lg" aria-hidden="true">
                        {initial(quote.name)}
                      </span>
                    }
                  />
                  <span>
                    <b>{quote.name}</b>
                    {quote.role && <small>{quote.role}</small>}
                  </span>
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>
    </Section>
  );
}
