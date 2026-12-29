import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Grid, Heading, Section } from './_shared';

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

      <Grid columns={settings.columns}>
        {blocks.map((block) => {
          const quote = block.settings as QuoteBlock;

          return (
            <figure key={block.id} data-academyos-block={block.id} className={`sdm-quote${quote.featured ? ' sdm-quote--featured' : ''}`}>
              <span className="sdm-quote__mark" aria-hidden="true">
                ”
              </span>

              {quote.text && <blockquote className="sdm-quote__text">{quote.text}</blockquote>}

              {quote.name && (
                <figcaption className="sdm-quote__by">
                  <SafeImage
                    src={quote.image}
                    alt={quote.name}
                    width={76}
                    height={76}
                    className="sdm-quote__avatar"
                    fallback={
                      <span className="sdm-quote__avatar" aria-hidden="true">
                        {quote.name.trim().charAt(0)}
                      </span>
                    }
                  />
                  <span>
                    <p className="sdm-quote__name">{quote.name}</p>
                    {quote.role && <p className="sdm-quote__role">{quote.role}</p>}
                  </span>
                </figcaption>
              )}
            </figure>
          );
        })}
      </Grid>
    </Section>
  );
}
