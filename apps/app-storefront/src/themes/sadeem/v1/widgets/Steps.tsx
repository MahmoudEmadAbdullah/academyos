import type { WidgetProps } from '@/types/theme';
import { Heading, Section } from './_shared';

interface StepsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
}

interface StepBlock {
  title?: string;
  text?: string;
}

export function Steps({ settings, blocks }: WidgetProps<StepsSettings>) {
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />

      <div className="sdm-steps">
        {blocks.map((block) => {
          const step = block.settings as StepBlock;

          return (
            <article key={block.id} data-academyos-block={block.id} className="sdm-step">
              <div>
                {step.title && <h3>{step.title}</h3>}
                {step.text && <p>{step.text}</p>}
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
