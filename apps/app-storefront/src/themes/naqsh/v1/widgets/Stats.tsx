import type { WidgetProps } from '@/types/theme';
import { Section } from './_shared';

interface StatsSettings {
  background?: string;
}

interface StatBlock {
  value?: string;
  label?: string;
}

export function Stats({ settings, blocks }: WidgetProps<StatsSettings>) {
  if (!blocks.length) return null;

  return (
    <Section background={settings.background} edge={9} className="nqd-stats-wrap">
      <div className="nqd-stats" style={{ '--cols': Math.min(blocks.length, 4) } as React.CSSProperties}>
        {blocks.map((block) => {
          const stat = block.settings as StatBlock;
          return (
            <div key={block.id} data-academyos-block={block.id}>
              <b className="nqd-cut" dir="auto">
                {stat.value}
              </b>
              <span>{stat.label}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
