import type { WidgetProps } from '@/types/theme';
import { Seal } from './_art';
import { Action, Eyebrow, Marked } from './_shared';

interface CtaSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondLabel?: string;
  secondHref?: string;
  sealValue?: string;
  sealLabel?: string;
}

interface CtaBlock {
  title?: string;
}

export function CallToAction({ settings, blocks }: WidgetProps<CtaSettings>) {
  const { title } = settings;
  if (!title) return null;
  const points = blocks.filter((block) => (block.settings as CtaBlock).title);

  return (
    <section className="hsa-section hsd-cta-wrap" data-band="default">
      <div className="hsa-container">
        <div className="hsd-cta">
          <span className="hsd-timegrid hsd-cta__grid" aria-hidden="true" />
          <div className="hsd-cta__text">
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            <h2>
              <Marked text={title} />
            </h2>
            {settings.subtitle ? <p>{settings.subtitle}</p> : null}
            {points.length ? (
              <ul>
                {points.map((block) => (
                  <li key={block.id} data-academyos-block={block.id}>
                    {(block.settings as CtaBlock).title}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="hsd-cta__do">
              <Action label={settings.buttonLabel} href={settings.buttonHref} />
              <Action label={settings.secondLabel} href={settings.secondHref} variant="ghost" />
            </div>
          </div>
          {settings.sealValue ? <Seal big={settings.sealValue} small={settings.sealLabel} tone="p" rotate={-8} className="hsd-cta__seal" /> : null}
        </div>
      </div>
    </section>
  );
}
