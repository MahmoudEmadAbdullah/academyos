import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { MarkLine, Num } from './_art';
import { Play, Heading, Section } from './_shared';

interface StepsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
  image?: string;
  cardTag?: string;
  cardTitle?: string;
  cardNote?: string;
}

interface StepBlock {
  title?: string;
  text?: string;
}

export function Steps({ settings, blocks, platform }: WidgetProps<StepsSettings>) {
  const steps = blocks.filter((block) => (block.settings as StepBlock).title);
  if (!steps.length) return null;

  const list = (
    <div>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <ol className="mtd-method__steps">
        {steps.map((block, index) => {
          const step = block.settings as StepBlock;
          return (
            <li key={block.id} data-academyos-block={block.id} className={index === 1 ? 'mtd-method__step mtd-method__step--on' : 'mtd-method__step'}>
              <Num value={index + 1} locale={platform.locale} />
              <b>{step.title}</b>
              {step.text ? <span>{step.text}</span> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <Section background={settings.background ?? 'tint'}>
      {settings.image ? (
        <div className="mtd-method">
          {list}
          <div className="mtd-method__art" data-band="ink">
            <span className="mtd-threads mtd-threads--full" aria-hidden="true" />
            <span className="mtd-player">
              <SafeImage src={settings.image} alt="" width={720} height={450} sizes="(max-width: 760px) 90vw, 560px" />
              <span className="mtd-player__play">
                <Play size={52} />
              </span>
              <span className="mtd-player__bar">
                <MarkLine percent={46} />
              </span>
            </span>
            {settings.cardTitle ? (
              <div className="mtd-float mtd-float--card">
                {settings.cardTag ? <small>{settings.cardTag}</small> : null}
                <b>{settings.cardTitle}</b>
                <MarkLine percent={64} />
                {settings.cardNote ? <p className="mtd-note">{settings.cardNote}</p> : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        list
      )}
    </Section>
  );
}
