import { SafeImage } from '@/components/SafeImage';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';

interface LogosSettings {
  title?: string;
  background?: string;
}

interface LogoBlock {
  name?: string;
  image?: string;
  href?: string;
}

export function Logos({ settings, blocks }: WidgetProps<LogosSettings>) {
  const logos = blocks.filter((block) => {
    const logo = block.settings as LogoBlock;
    return logo.name || logo.image;
  });
  if (!logos.length) return null;

  return (
    <section className="atr-logos">
      <div className="atr-container atr-logos__inner">
        {settings.title && <span className="atr-logos__label">{settings.title}</span>}
        <div className="atr-logos__marquee">
          <div className="atr-logos__track">
            <Row logos={logos} />
            <Row logos={logos} clone />
          </div>
        </div>
      </div>
    </section>
  );
}

function Row({ logos, clone }: { logos: Block[]; clone?: boolean }) {
  return (
    <div className="atr-logos__row" aria-hidden={clone || undefined}>
      {logos.map((block) => {
        const logo = block.settings as LogoBlock;
        return (
          <span
            key={block.id}
            className="atr-logos__item"
            {...(clone ? {} : { 'data-academyos-block': block.id })}
          >
            {logo.image ? (
              <SafeImage
                src={logo.image}
                alt={clone ? '' : (logo.name ?? '')}
                width={140}
                height={34}
                fallback={<span dir="auto">{logo.name}</span>}
              />
            ) : (
              <span dir="auto">{logo.name}</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
