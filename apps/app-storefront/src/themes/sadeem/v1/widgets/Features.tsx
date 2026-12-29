import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Seal } from './_art';
import { Heading, Play, Section } from './_shared';

interface FeaturesSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  columns?: number;
  background?: string;
  image?: string;
  align?: string;
}

interface FeatureBlock {
  title?: string;
  text?: string;
  icon?: string;
  art?: string;
}

export function Features({ settings, blocks }: WidgetProps<FeaturesSettings>) {
  if (!blocks.length) return null;

  const tiles = (
    <div className="sdm-mosaic" data-count={Math.min(blocks.length, 6)}>
      {blocks.map((block, index) => {
        const feature = block.settings as FeatureBlock;
        return (
          <article key={block.id} data-academyos-block={block.id} className="sdm-cell">
            <div className="sdm-cell__art" aria-hidden="true">
              <Art kind={feature.art} icon={feature.icon} index={index} />
            </div>
            {feature.title && <h3 className="sdm-cell__title">{feature.title}</h3>}
            {feature.text && <p className="sdm-cell__text">{feature.text}</p>}
          </article>
        );
      })}
    </div>
  );

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        align={settings.align}
      />
      {settings.image ? (
        <div className="sdm-split">
          {tiles}
          <div className="sdm-split__media">
            <SafeImage src={settings.image} alt={settings.title ?? ''} width={640} height={720} fallback={null} />
          </div>
        </div>
      ) : (
        tiles
      )}
    </Section>
  );
}

function Art({ kind, icon, index }: { kind?: string; icon?: string; index: number }) {
  switch (kind) {
    case 'player':
      return (
        <div className="sdm-art-player">
          <span className="sdm-art-player__btn">
            <Play size={18} />
          </span>
          <div className="sdm-art-player__line">
            <i />
          </div>
        </div>
      );
    case 'seal':
      return <Seal size={92} />;
    case 'ring':
      return (
        <div className="sdm-art-ring">
          <span />
        </div>
      );
    case 'bars':
      return (
        <div className="sdm-art-bars">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      );
    default:
      return <span className="sdm-cell__index">{icon || String(index + 1).padStart(2, '0')}</span>;
  }
}
