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
    <section className="atr-section ath-closing-wrap">
      <div className="atr-container">
        <div className="ath-closing">
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          {settings.eyebrow && <Eyebrow>{settings.eyebrow}</Eyebrow>}
          <h2>
            <Marked text={title} />
          </h2>
          {settings.subtitle && <p>{settings.subtitle}</p>}
          <Action label={settings.buttonLabel} href={settings.buttonHref} variant="light" />
          {points.length > 0 && (
            <ul>
              {points.map((block) => (
                <li key={block.id} data-academyos-block={block.id}>
                  {(block.settings as CtaBlock).title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
