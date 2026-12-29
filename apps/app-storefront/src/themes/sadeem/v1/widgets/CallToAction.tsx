import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Action, Eyebrow, Marked } from './_shared';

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

  const points = blocks.filter((block) => (block.settings as CtaBlock).title);

  return (
    <section className="sdm-section">
      <div className="sdm-container">
        <div className={`sdm-final${settings.image ? ' sdm-final--split' : ''}`}>
          <div className="sdm-final__copy">
            {settings.eyebrow && <Eyebrow>{settings.eyebrow}</Eyebrow>}
            <h2 className="sdm-final__title">
              <Marked text={title} />
            </h2>
            {settings.subtitle && <p className="sdm-final__text">{settings.subtitle}</p>}
            <Action label={settings.buttonLabel} href={settings.buttonHref} arrow />

            {points.length > 0 && (
              <ul className="sdm-final__points">
                {points.map((block) => {
                  const point = block.settings as CtaBlock;
                  return (
                    <li key={block.id} data-academyos-block={block.id}>
                      <b>{point.title}</b>
                      {point.text && <span>{point.text}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {settings.image && (
            <div className="sdm-final__media">
              <SafeImage src={settings.image} alt="" width={720} height={760} fallback={null} />
              {settings.floatLabel && <span className="sdm-tag sdm-tag--gold">{settings.floatLabel}</span>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
