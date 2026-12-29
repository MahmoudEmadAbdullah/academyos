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
        className={cx('rwq-quotes', lead && ordered.length > 1 && 'rwq-quotes--lead')}
        style={{ '--cols': Number(settings.columns) || 3 } as React.CSSProperties}
      >
        {ordered.map((block) => {
          const quote = block.settings as QuoteBlock;
          return (
            <figure key={block.id} data-academyos-block={block.id} className={cx('rwq-quote', quote.featured && 'rwq-quote--featured')}>
              <span className="rwq-quote__mark" aria-hidden="true">
                ”
              </span>
              {quote.text && <blockquote>{quote.text}</blockquote>}
              {quote.name && (
                <figcaption className="rwq-quote__by">
                  <SafeImage
                    src={quote.image}
                    alt=""
                    width={80}
                    height={80}
                    className="rwq-avatar rwq-avatar--lg"
                    fallback={
                      <span className="rwq-avatar rwq-avatar--lg" aria-hidden="true">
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
