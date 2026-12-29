import { SmartLink } from '@/components/SmartLink';
import { SaleCountdown } from '@/components/SaleCountdown';
import { excerpt } from '@/components/FormattedText';
import { cardPrice } from '@/lib/live-price';
import { formatFor, getMessages } from '@/lib/i18n';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Portal } from './_art';
import { Eyebrow } from './_shared';

interface SpotlightSettings {
  eyebrow?: string;
  buttonLabel?: string;
  image?: string;
  background?: string;
}

export function CourseSpotlight({ section, settings, platform }: WidgetProps<SpotlightSettings>) {
  const course = (section.resolved?.courses as CourseCard[] | undefined)?.[0];
  if (!course) return null;
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const price = course.price ? cardPrice(course.price) : null;
  const money = price && course.price ? f.money(price.amountMinor, course.price.currency) : null;

  return (
    <section className="nqs-section nqd-spot-wrap" data-band={settings.background ?? 'default'}>
      <div className="nqs-container">
        <article className="nqd-spot">
          <Portal w={1240} h={460} seed={91} rings={8} rx={0.488} ry={0.47} core={0.9} sq={6} wobble={0.016} start={2} points={40} />
          {settings.image ? (
            <span className="nqd-spot__img">
              <Portal w={500} h={460} seed={14} rings={6} src={settings.image} position="50% 8%" cx={0.5} rx={0.44} ry={0.44} core={0.74} wobble={0.08} start={2} sizes="(max-width: 1080px) 30vw, 400px" />
            </span>
          ) : null}
          <div className="nqd-spot__in">
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            <h2>{course.title}</h2>
            {course.description ? <p>{excerpt(course.description)}</p> : null}
            <div className="nqd-spot__do">
              {price?.wasMinor && course.price?.earlyEndsAt ? <SaleCountdown endsAt={course.price.earlyEndsAt} compact /> : null}
              <SmartLink href={course.href} className="nqs-btn nqs-btn--light">
                {settings.buttonLabel || m.course.start}
                {money ? `${m.common.sep}${money}` : ''}
              </SmartLink>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
