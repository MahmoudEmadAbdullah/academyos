import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { isPlaceholder } from './_art';
import { Action, Eyebrow, Marked, cx } from './_shared';

interface CtaSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  buttonLabel?: string;
  buttonHref?: string;
  image?: string;
  floatLabel?: string;
  tone?: string;
}

interface CtaBlock {
  title?: string;
  text?: string;
  icon?: string;
}

export function CallToAction({ settings, blocks }: WidgetProps<CtaSettings>) {
  const { title } = settings;
  if (!title) return null;
  const image = settings.image && !isPlaceholder(settings.image) ? settings.image : null;

  return (
    <section className="acd-section acd-section--default acd-cta-wrap">
      <div className="acd-container">
        <div className={cx('acd-cta', settings.tone === 'ink' ? 'acd-cta--ink' : 'acd-cta--primary', image && 'acd-cta--media')}>
          <div className="acd-glow acd-cta__glow" aria-hidden="true" />
          <div className="acd-cta__copy">
            {settings.eyebrow && <Eyebrow>{settings.eyebrow}</Eyebrow>}
            <h2>
              <Marked text={title} />
            </h2>
            {settings.subtitle && <p className="acd-cta__text">{settings.subtitle}</p>}

            {blocks.length > 0 && (
              <ul className="acd-cta__points">
                {blocks.map((block) => {
                  const point = block.settings as CtaBlock;
                  return (
                    <li key={block.id} data-academyos-block={block.id}>
                      {point.icon && <span aria-hidden="true">{point.icon}</span>}
                      <div>
                        {point.title && <b>{point.title}</b>}
                        {point.text && <p>{point.text}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="acd-cta__actions">
              <Action label={settings.buttonLabel} href={settings.buttonHref} variant="light" arrow />
            </div>
          </div>

          {image && (
            <div className="acd-cta__media">
              <SafeImage src={image} alt="" width={640} height={720} className="acd-art" fallback={null} />
              {settings.floatLabel && <span className="acd-chip acd-chip--glass acd-cta__float">{settings.floatLabel}</span>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
