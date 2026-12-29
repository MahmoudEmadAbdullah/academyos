import type { WidgetProps } from '@/types/theme';
import { PitWaves } from './_art';
import { Action, Eyebrow, Marked } from './_shared';

interface CtaSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

interface CtaBlock {
  title?: string;
}

export function CallToAction({ settings, blocks }: WidgetProps<CtaSettings>) {
  const { title } = settings;
  if (!title) return null;
  const points = blocks.filter((block) => (block.settings as CtaBlock).title);

  return (
    <section className="nqd-pit" data-band="pit">
      <PitWaves />
      <div className="nqs-container nqd-pit__in">
        {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
        <h2>
          <Marked text={title} />
        </h2>
        {settings.subtitle ? <p>{settings.subtitle}</p> : null}
        <Action label={settings.buttonLabel} href={settings.buttonHref} variant="light" />
        {points.length ? (
          <ul>
            {points.map((block) => (
              <li key={block.id} data-academyos-block={block.id}>
                {(block.settings as CtaBlock).title}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
