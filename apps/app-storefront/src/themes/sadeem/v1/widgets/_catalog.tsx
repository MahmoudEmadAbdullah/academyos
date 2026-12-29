import { CardTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { cardPrice } from '@/lib/live-price';
import type { CourseCard, PlatformSummary } from '@/types/platform';
import { Media } from './_art';

export interface PosterData {
  id: string;
  block?: string;
  href?: string;
  title: string;
  tutor?: CardTutorData;
  cover?: string | null;
  rating?: number | null;
  count?: string;
  note?: string;
  badge?: string;
  price?: string;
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
    note: course.certificate ? m.course.withCertificate : undefined,
    badge: price?.wasMinor ? m.sale.badge : undefined,
    price: course.access === 'free' ? m.common.free : price && course.price ? f.money(price.amountMinor, course.price.currency) : undefined,
    was: price?.wasMinor && course.price ? f.money(price.wasMinor, course.price.currency) : undefined,
    certificate: course.certificate,
  };
}

export function Poster({ poster, platform }: { poster: PosterData; platform: PlatformSummary }) {
  const f = formatFor(platform.locale);
  const body = (
    <>
      <span className="sdm-pcard__art">
        <Media src={poster.cover} alt="" seed={`course-${poster.title}`} width={520} height={390} sizes="(max-width: 640px) 46vw, 300px" />
        {poster.badge ? <span className="sdm-pcard__badge">{poster.badge}</span> : null}
        {poster.rating ? <span className="sdm-pcard__rate">★ {f.number(poster.rating, 1)}</span> : null}
        {poster.count ? <span className="sdm-pcard__count">{poster.count}</span> : null}
      </span>
      <span className="sdm-pcard__title">{poster.title}</span>
        {poster.tutor ? <CardTutor tutor={poster.tutor} caption={getMessages(platform.locale).instructors.cardCaption} className="sdm-pcard__by" /> : null}
      {poster.note || poster.price ? (
        <span className="sdm-pcard__row">
          <span>{poster.note}</span>
          {poster.price ? (
            <span className="sdm-pcard__price" dir="auto">
              {poster.price}
              {poster.was ? <s>{poster.was}</s> : null}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );

  return poster.href ? (
    <SmartLink href={poster.href} className="sdm-pcard" data-academyos-block={poster.block}>
      {body}
    </SmartLink>
  ) : (
    <article className="sdm-pcard" data-academyos-block={poster.block}>
      {body}
    </article>
  );
}
