import type { WidgetProps } from '@/types/theme';
import { subject } from './_art';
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
  const steps = blocks.filter((block) => (block.settings as StepBlock).title);
  if (!steps.length) return null;
  const number = new Intl.NumberFormat(platform.locale === 'en' ? 'en' : 'ar-EG');

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <ol className="hsd-steps">
        {steps.map((block, index) => {
          const step = block.settings as StepBlock;
          return (
            <li key={block.id} data-academyos-block={block.id} className="hsd-period hsd-steps__item" style={subject(index)}>
              <span className="hsd-grade__num">{number.format(index + 1)}</span>
              <span>
                <b>{step.title}</b>
                {step.text ? <small>{step.text}</small> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
