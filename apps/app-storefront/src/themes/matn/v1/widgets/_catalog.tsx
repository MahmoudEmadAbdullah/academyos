import { CardTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { excerpt } from '@/components/FormattedText';
import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { cardPrice } from '@/lib/live-price';
import type { CourseCard, PlatformSummary } from '@/types/platform';
import { Cover, Num, Ribbon } from './_art';
import { cx } from './_shared';

export interface PosterData {
  id: string;
  block?: string;
  href?: string;
  title: string;
  tutor?: CardTutorData;
  cover?: string | null;
  rating?: number | null;
  count?: string;
  duration?: string;
  blurb?: string;
  sale?: boolean;
  price?: string;
  free?: boolean;
  was?: string;
  certificate?: boolean;
}

export function toPoster(course: CourseCard, platform: PlatformSummary): PosterData {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const price = course.price ? cardPrice(course.price) : null;

  return {
    id: course.id,
    href: course.href,
    title: course.title,
    tutor: courseTutor(course),
    cover: course.cover,
    rating: course.rating?.average,
    count: course.lessons ? m.common.lessons(course.lessons) : undefined,
    duration: course.durationSec ? m.common.duration(course.durationSec) ?? undefined : undefined,
    blurb: course.description ? excerpt(course.description) ?? undefined : undefined,
    sale: Boolean(price?.wasMinor),
    free: course.access === 'free',
    price: course.access === 'free' ? m.common.free : price && course.price ? f.money(price.amountMinor, course.price.currency) : undefined,
    was: price?.wasMinor && course.price ? f.money(price.wasMinor, course.price.currency) : undefined,
    certificate: course.certificate,
  };
}

export function Price({ value, was, free }: { value: string; was?: string; free?: boolean }) {
  const [amount, ...unit] = value.split(/\s+/);
  return (
    <span className={cx('mtd-price', free && 'mtd-price--free')} dir="auto">
      {free ? value : amount}
      {!free && unit.length ? <small> {unit.join(' ')}</small> : null}
      {was ? <s>{was}</s> : null}
    </span>
  );
}

export function Poster({
  poster,
  platform,
  rank,
  lead,
  kicker,
}: {
  poster: PosterData;
  platform: PlatformSummary;
  rank?: number;
  lead?: boolean;
  kicker?: string;
}) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const facts = [poster.duration, poster.count, poster.rating ? `★ ${f.number(poster.rating, 1)}` : null].filter(Boolean) as string[];
  const body = (
    <>
      {poster.sale ? <Ribbon /> : null}
      <Cover src={poster.cover} title={poster.title} priority={lead} sizes={lead ? '(max-width: 760px) 92vw, 620px' : '(max-width: 760px) 92vw, 380px'} className="mtd-card__cover">
        {rank ? <Num value={rank} locale={platform.locale} className="mtd-card__num" /> : null}
        {poster.sale ? <span className="mtd-card__sale">{m.sale.badge}</span> : null}
      </Cover>
      <span className="mtd-card__body">
        {kicker ? <span className="mtd-card__kick">{kicker}</span> : null}
        <span className="mtd-card__title">{poster.title}</span>
        {poster.tutor ? <CardTutor tutor={poster.tutor} caption={getMessages(platform.locale).instructors.cardCaption} className="mtd-card__by" /> : null}
        {poster.blurb ? <span className="mtd-card__blurb">{poster.blurb}</span> : null}
        {facts.length ? (
          <span className="mtd-card__facts">
            {facts.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </span>
        ) : null}
      </span>
      <span className="mtd-card__foot">
        {poster.price ? <Price value={poster.price} was={poster.was} free={poster.free} /> : <span />}
        <span className="mtd-card__go">{m.theme.details}</span>
      </span>
    </>
  );
  const className = cx('mtd-card', lead && 'mtd-card--lead');

  return poster.href ? (
    <SmartLink href={poster.href} className={className} data-academyos-block={poster.block}>
      {body}
    </SmartLink>
  ) : (
    <article className={className} data-academyos-block={poster.block}>
      {body}
    </article>
  );
}
