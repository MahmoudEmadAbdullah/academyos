import { formatFor } from '@/lib/i18n';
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

export function Steps({ settings, blocks, platform }: WidgetProps<StepsSettings>) {
  if (!blocks.length) return null;
  const f = formatFor(platform.locale);

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />

      <ol className="rwq-steps" style={{ '--cols': Math.min(blocks.length, 4) } as React.CSSProperties}>
        {blocks.map((block, index) => {
          const step = block.settings as StepBlock;
          return (
            <li key={block.id} data-academyos-block={block.id} className="rwq-step">
              <span className="rwq-step__n" aria-hidden="true">
                {f.number(index + 1)}
              </span>
              {step.title && <h3>{step.title}</h3>}
              {step.text && <p>{step.text}</p>}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
