import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

interface StatsSettings {
  title?: string;
  subtitle?: string;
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

  return (
    <Section background={settings.background} className="adw-section--stats">
      <Heading title={settings.title} subtitle={settings.subtitle} align={settings.align} />
      <div className="adw-stats" style={{ '--cols': blocks.length } as React.CSSProperties}>
        {blocks.map((block) => {
          const stat = block.settings as StatBlock;
          return (
            <div key={block.id} data-academyos-block={block.id} className="adw-stat">
              <span className="adw-stat__value" dir="auto">
                {stat.value}
              </span>
              <span className="adw-stat__label">{stat.label}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
