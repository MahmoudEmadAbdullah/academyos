import { SafeImage } from '@/components/SafeImage';
import type { Block } from '@/types/platform';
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

function Quote({ block, clone }: { block: Block; clone?: boolean }) {
  const quote = block.settings as QuoteBlock;
  return (
    <figure className="nqd-quote" {...(clone ? { 'aria-hidden': true } : { 'data-academyos-block': block.id })}>
      <span className="nqd-stars" aria-hidden="true">
        ★★★★★
      </span>
      {quote.text ? <blockquote>{quote.text}</blockquote> : null}
      {quote.name ? (
        <figcaption>
          <SafeImage
            src={quote.image}
            alt=""
            width={72}
            height={72}
            className="nqd-quote__face"
            fallback={
              <span className="nqd-quote__face" aria-hidden="true">
                {quote.name.trim().charAt(0)}
              </span>
            }
          />
          <span>
            {quote.name}
            {quote.role ? <small>{quote.role}</small> : null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function Testimonials({ settings, blocks }: WidgetProps<TestimonialsSettings>) {
  if (!blocks.length) return null;
  const half = Math.ceil(blocks.length / 2);
  const second = [...blocks.slice(half), ...blocks.slice(0, half)];

  return (
    <Section background={settings.background} wide className="nqd-quotes-wrap">
      <div className="nqs-container">
        <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      </div>
      <div className="nqd-belts">
        <div className="nqd-belt">
          {blocks.map((block) => (
            <Quote key={block.id} block={block} />
          ))}
          {blocks.map((block) => (
            <Quote key={block.id} block={block} clone />
          ))}
        </div>
        {blocks.length > 2 ? (
          <div className="nqd-belt nqd-belt--b" aria-hidden="true">
            {[...second, ...second].map((block, index) => (
              <Quote key={`${block.id}-${index}`} block={block} clone />
            ))}
          </div>
        ) : null}
      </div>
    </Section>
  );
}
