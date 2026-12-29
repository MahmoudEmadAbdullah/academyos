import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import { SaleCountdown } from '@/components/SaleCountdown';
import { excerpt } from '@/components/FormattedText';
import { cardPrice } from '@/lib/live-price';
import { formatFor, getMessages } from '@/lib/i18n';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Eyebrow } from './_shared';

interface SpotlightSettings {
  eyebrow?: string;
  buttonLabel?: string;
  image1?: string;
  image2?: string;
}

export function CourseSpotlight({ section, settings, platform }: WidgetProps<SpotlightSettings>) {
  const course = (section.resolved?.courses as CourseCard[] | undefined)?.[0];
  if (!course) return null;
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const price = course.price ? cardPrice(course.price) : null;
  const money = price && course.price ? f.money(price.amountMinor, course.price.currency) : null;

  return (
    <section className="atr-section">
      <div className="atr-container">
        <article className="ath-spot">
          <div>
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            <h2>{course.title}</h2>
            {course.description ? <p>{excerpt(course.description)}</p> : null}
            <div className="ath-spot__do">
              {price?.wasMinor && course.price?.earlyEndsAt ? <SaleCountdown endsAt={course.price.earlyEndsAt} compact /> : null}
              <SmartLink href={course.href} className="atr-btn atr-btn--light">
                {settings.buttonLabel || m.course.start}
                {money ? ` · ${money}` : ''}
              </SmartLink>
            </div>
          </div>
          <div className="ath-spot__art" aria-hidden="true">
            {[settings.image1, settings.image2].map((image, index) => (
              <span key={index} className={`ath-cap ath-cap--s${index + 1}`}>
                {image ? <SafeImage src={image} alt="" width={420} height={640} fallback={null} /> : null}
              </span>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
