import type { WidgetProps } from '@/types/theme';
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

export function CallToAction({ settings, blocks, platform }: WidgetProps<CtaSettings>) {
  const { title } = settings;
  if (!title) return null;
  const points = blocks.filter((block) => (block.settings as CtaBlock).title);
  const number = new Intl.NumberFormat(platform.locale === 'en' ? 'en' : 'ar-EG');

  return (
    <section className="mtn-section mtd-cta-wrap" data-band="default">
      <div className="mtn-container">
        <div className="mtd-cta" data-band="ink">
          <span className="mtd-threads mtd-threads--full" aria-hidden="true" />
          <div className="mtd-cta__text">
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            <h2>
              <Marked text={title} />
            </h2>
            {settings.subtitle ? <p>{settings.subtitle}</p> : null}
            <Action label={settings.buttonLabel} href={settings.buttonHref} variant="accent" />
          </div>
          {points.length ? (
            <aside className="mtd-notes">
              {points.map((block, index) => (
                <p key={block.id} className="mtd-note" data-academyos-block={block.id}>
                  <b>{number.format(index + 1)}</b>
                  {(block.settings as CtaBlock).title}
                </p>
              ))}
            </aside>
          ) : null}
        </div>
      </div>
    </section>
  );
}
