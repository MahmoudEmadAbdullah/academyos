import { SafeImage } from '@/components/SafeImage';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Media, Portrait, isPlaceholder } from './_art';
import { Action, Marked, cx, toLines } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  align?: string;
  bentoColumns?: string;
}

interface CellSettings {
  kind?: string;
  tone?: string;
  image?: string;
  title?: string;
  text?: string;
  images?: string;
  tall?: boolean;
}

export function Hero({ settings, blocks }: WidgetProps<HeroSettings>) {
  const { title } = settings;
  if (!title) return null;

  const cells = blocks.filter((block) => {
    const cell = block.settings as CellSettings;
    return cell.kind === 'photo' ? Boolean(cell.image) : Boolean(cell.title);
  });
  const solo = cells.length === 0 || settings.align === 'center';

  return (
    <section className={cx('acd-hero', solo ? 'acd-hero--center' : 'acd-hero--split')}>
      <div className="acd-hero__paper" aria-hidden="true" />
      <div className="acd-glow acd-hero__glow" aria-hidden="true" />
      <div className="acd-container acd-hero__grid">
        <div className="acd-hero__copy">
          {settings.badge && (
            <span className="acd-hero__badge">
              <i aria-hidden="true" />
              {settings.badge}
            </span>
          )}
          <h1 className="acd-hero__title">
            <Marked text={title} />
          </h1>
          {settings.subtitle && <p className="acd-hero__text">{settings.subtitle}</p>}
          {(settings.buttonLabel || settings.secondaryLabel) && (
            <div className="acd-hero__actions">
              <Action label={settings.buttonLabel} href={settings.buttonHref} arrow />
              <Action label={settings.secondaryLabel} href={settings.secondaryHref} variant="ghost" />
            </div>
          )}
        </div>

        {!solo && (
          <div className="acd-collage" data-columns={settings.bentoColumns === '2' ? '2' : '3'}>
            {cells.map((block, index) => (
              <Cell key={block.id} block={block} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Cell({ block, index }: { block: Block; index: number }) {
  const cell = block.settings as CellSettings;
  const className = cx('acd-collage__cell', cell.tall && 'acd-collage__cell--tall', `acd-collage__cell--${cell.kind === 'photo' ? 'photo' : 'note'}`);

  if (cell.kind === 'photo') {
    return (
      <div className={className} data-academyos-block={block.id} data-i={index % 6}>
        <Media src={cell.image} alt={cell.title ?? ''} seed={`hero-${block.id}`} kind="portrait" width={520} height={720} priority={index < 2} />
      </div>
    );
  }

  const cluster = toLines(cell.images).slice(0, 5);

  return (
    <div className={className} data-academyos-block={block.id} data-tone={cell.tone ?? 'plain'} data-i={index % 6}>
      <h3>{cell.title}</h3>
      {cell.text && <p>{cell.text}</p>}
      {cluster.length > 0 && (
        <div className="acd-cluster">
          {cluster.map((src, i) => (
            <span key={i} className="acd-cluster__face">
              {isPlaceholder(src) ? (
                <Portrait seed={`face-${block.id}-${i}`} />
              ) : (
                <SafeImage src={src} alt="" width={80} height={80} className="acd-art" fallback={<Portrait seed={`face-${block.id}-${i}`} />} />
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
