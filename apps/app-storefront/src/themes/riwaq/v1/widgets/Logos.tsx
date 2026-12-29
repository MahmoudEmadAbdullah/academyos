import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { cx } from './_shared';

interface LogosSettings {
  title?: string;
  background?: string;
}

interface LogoBlock {
  name?: string;
  image?: string;
}

export function Logos({ settings, blocks }: WidgetProps<LogosSettings>) {
  if (!blocks.length) return null;

  const row = (copy: number) => (
    <div className="rwq-logos__row" aria-hidden={copy === 1 || undefined}>
      {blocks.map((block) => {
        const logo = block.settings as LogoBlock;
        return (
          <span key={`${copy}-${block.id}`} data-academyos-block={copy === 0 ? block.id : undefined} className="rwq-logos__item">
            {logo.image ? (
              <SafeImage src={logo.image} alt={logo.name ?? ''} width={140} height={36} fallback={<span>{logo.name}</span>} />
            ) : (
              <span>{logo.name}</span>
            )}
          </span>
        );
      })}
    </div>
  );

  return (
    <section className={cx('rwq-logos', settings.background === 'default' ? null : 'rwq-logos--tint')}>
      <div className="rwq-container rwq-logos__inner">
        {settings.title && <p className="rwq-logos__label">{settings.title}</p>}
        <div className="rwq-logos__track">
          {row(0)}
          {blocks.length > 2 ? row(1) : null}
        </div>
      </div>
    </section>
  );
}
