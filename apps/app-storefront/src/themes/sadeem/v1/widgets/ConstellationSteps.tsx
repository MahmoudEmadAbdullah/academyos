import type { WidgetProps } from '@/types/theme';
import { Constellation } from './_art';
import { Heading, Section } from './_shared';

interface StepsSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  background?: string;
}

interface StepBlock {
  title?: string;
  text?: string;
}

export function ConstellationSteps({ settings, blocks }: WidgetProps<StepsSettings>) {
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <Constellation total={12} done={7} height={120} />
      <div className="sdm-cosmos" style={{ '--cols': Math.min(blocks.length, 4) } as React.CSSProperties}>
        {blocks.map((block) => {
          const step = block.settings as StepBlock;
          return (
            <div key={block.id} data-academyos-block={block.id}>
              {step.title ? <h3>{step.title}</h3> : null}
              {step.text ? <p>{step.text}</p> : null}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
