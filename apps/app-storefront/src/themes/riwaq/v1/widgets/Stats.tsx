import type { WidgetProps } from '@/types/theme';
import { Heading } from './_shared';

interface StatsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  columns?: number;
  background?: string;
  align?: string;
}

interface StatBlock {
  value?: string;
  label?: string;
}

export function Stats({ settings, blocks }: WidgetProps<StatsSettings>) {
  if (!blocks.length) return null;
  const light = settings.background === 'surface';
  const hasHeading = Boolean(settings.title || settings.subtitle || settings.eyebrow);

  return (
    <section className={light ? 'rwq-stats rwq-stats--light' : 'rwq-stats'}>
      <div className="rwq-glow rwq-stats__glow" aria-hidden="true" />
      <div className={hasHeading ? 'rwq-container rwq-stats__inner' : 'rwq-container rwq-stats__inner rwq-stats__inner--solo'}>
        {hasHeading && <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />}
        <div className="rwq-stats__grid" style={{ '--cols': Math.min(Number(settings.columns) || blocks.length, 4) } as React.CSSProperties}>
          {blocks.map((block) => {
            const stat = block.settings as StatBlock;
            return (
              <div key={block.id} data-academyos-block={block.id} className="rwq-stat">
                <b dir="auto">{stat.value}</b>
                {stat.label && <span>{stat.label}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
