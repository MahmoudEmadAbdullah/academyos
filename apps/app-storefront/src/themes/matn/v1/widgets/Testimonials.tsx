import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

interface TestimonialsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
}

interface QuoteBlock {
  text?: string;
  name?: string;
  role?: string;
  image?: string;
}

export function Testimonials({ settings, blocks }: WidgetProps<TestimonialsSettings>) {
  const quotes = blocks.filter((block) => (block.settings as QuoteBlock).text);
  if (!quotes.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div className="mtd-revs">
        {quotes.map((block) => {
          const quote = block.settings as QuoteBlock;
          return (
            <figure key={block.id} className="mtd-rev" data-academyos-block={block.id}>
              <span className="mtd-rev__stars" aria-hidden="true">
                ★★★★★
              </span>
              <blockquote>{quote.text}</blockquote>
              {quote.name ? (
                <figcaption>
                  <SafeImage src={quote.image} alt="" width={80} height={80} className="mtd-rev__face" fallback={<span className="mtd-rev__face">{quote.name.trim().charAt(0)}</span>} />
                  <span>
                    <b>{quote.name}</b>
                    {quote.role}
                  </span>
                </figcaption>
              ) : null}
            </figure>
          );
        })}
      </div>
    </Section>
  );
}
