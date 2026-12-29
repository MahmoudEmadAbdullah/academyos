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
  if (!blocks.length) return null;

  return (
    <Section background={settings.background ?? 'tint'}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div className="hsd-notes">
        {blocks.map((block) => {
          const quote = block.settings as QuoteBlock;
          return (
            <figure key={block.id} className="hsd-note" data-academyos-block={block.id}>
              <span className="hsd-stars" aria-hidden="true">
                ★★★★★
              </span>
              {quote.text ? <blockquote>{quote.text}</blockquote> : null}
              {quote.name ? (
                <figcaption>
                  <SafeImage
                    src={quote.image}
                    alt=""
                    width={84}
                    height={84}
                    className="hsd-note__face"
                    fallback={
                      <span className="hsd-note__face" aria-hidden="true">
                        {quote.name.trim().charAt(0)}
                      </span>
                    }
                  />
                  <span>
                    <b>{quote.name}</b>
                    {quote.role ? <small>{quote.role}</small> : null}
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
