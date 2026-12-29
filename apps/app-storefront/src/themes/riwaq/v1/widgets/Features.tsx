import type { WidgetProps } from '@/types/theme';
import { Media } from './_art';
import { Heading, Section, cx } from './_shared';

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
}

function spanOf(index: number, count: number): string {
  if (count === 1) return 'full';
  if (count === 2) return 'half';
  if (index === 0) return 'lead';
  if (index <= 2) return 'third';
  const rest = count - 3;
  if (rest === 1) return 'full';
  if (rest === 2 || index <= 4) return 'half';
  return 'third';
}

export function Features({ settings, blocks }: WidgetProps<FeaturesSettings>) {
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align={settings.align} />

      <div className="rwq-bento">
        {blocks.map((block, index) => {
          const feature = block.settings as FeatureBlock;
          const span = spanOf(index, blocks.length);

          return (
            <article
              key={block.id}
              data-academyos-block={block.id}
              className={cx('rwq-tile', `rwq-tile--${span}`, index === 4 && 'rwq-tile--ink')}
            >
              <div className="rwq-tile__text">
                {feature.icon && (
                  <span className="rwq-tile__icon" aria-hidden="true">
                    {feature.icon}
                  </span>
                )}
                {feature.title && <h3>{feature.title}</h3>}
                {feature.text && <p>{feature.text}</p>}
              </div>
              {span === 'lead' && settings.image && (
                <div className="rwq-tile__visual">
                  <Media src={settings.image} alt="" seed={`feature-${block.id}`} width={720} height={450} />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
