import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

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

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />

      <div className="ath-quotes">
        {blocks.map((block) => {
          const quote = block.settings as QuoteBlock;
          return (
            <figure key={block.id} data-academyos-block={block.id} className="ath-quote" data-hi={quote.featured || undefined}>
              <span className="ath-stars" aria-hidden="true">★★★★★</span>
              {quote.text && <blockquote>{quote.text}</blockquote>}
              {quote.name && (
                <figcaption>
                  <SafeImage
                    src={quote.image}
                    alt=""
                    width={80}
                    height={80}
                    className="ath-quote__face"
                    fallback={
                      <span className="ath-quote__face" aria-hidden="true">
                        {quote.name.trim().charAt(0)}
                      </span>
                    }
                  />
                  <span>
                    {quote.name}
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
