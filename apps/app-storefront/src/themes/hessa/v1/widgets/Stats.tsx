import type { WidgetProps } from '@/types/theme';
import { Seal, type SealTone } from './_art';
import { Section } from './_shared';

interface StatsSettings {
  background?: string;
}

interface StatBlock {
  value?: string;
  label?: string;
}

const TONES: SealTone[] = ['sun', 'p', 'white', 'sun'];
const TILT = [-6, 7, -3, 9];

export function Stats({ settings, blocks }: WidgetProps<StatsSettings>) {
  const stats = blocks.filter((block) => (block.settings as StatBlock).value);
  if (!stats.length) return null;

  return (
    <Section background={settings.background}>
      <div className="hsd-stats">
        {stats.map((block, index) => {
          const stat = block.settings as StatBlock;
          return (
            <div key={block.id} data-academyos-block={block.id}>
              <Seal big={stat.value} small={stat.label} tone={TONES[index % 4]} rotate={TILT[index % 4]} size={150} />
            </div>
          );
        })}
      </div>
    </Section>
  );
}
