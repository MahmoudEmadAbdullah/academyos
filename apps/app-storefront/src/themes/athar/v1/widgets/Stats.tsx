import type { WidgetProps } from '@/types/theme';

interface StatBlock {
  value?: string;
  label?: string;
}

export function Stats({ blocks }: WidgetProps<Record<string, never>>) {
  if (!blocks.length) return null;

  return (
    <section className="atr-container ath-stats-wrap">
      <div className="ath-stats" style={{ '--cols': blocks.length } as React.CSSProperties}>
        {blocks.map((block) => {
          const stat = block.settings as StatBlock;
          return (
            <div key={block.id} data-academyos-block={block.id}>
              <b dir="auto">{stat.value}</b>
              <span>{stat.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
