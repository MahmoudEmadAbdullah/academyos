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
  const m = getMessages(platform.locale);
  const body = (
    <>
      <span className="ath-cover">
        <Media src={poster.cover} alt="" seed={`course-${poster.title}`} width={520} height={358} sizes="(max-width: 760px) 46vw, 300px" />
        {poster.badge ? <span className="ath-pill">{poster.badge}</span> : null}
      </span>
      <span className="ath-course__body">
        <span className="ath-course__title">{poster.title}</span>
        {poster.tutor ? <CardTutor tutor={poster.tutor} caption={getMessages(platform.locale).instructors.cardCaption} className="ath-course__by" /> : null}
        <span className="ath-course__meta">
          {poster.count ? <span>{poster.count}</span> : null}
          {poster.rating ? <span>★ {f.number(poster.rating, 1)}</span> : null}
        </span>
        <span className="ath-course__foot">
          {poster.price ? (
            <span className="ath-price" dir="auto">
              {poster.price}
              {poster.was ? <s>{poster.was}</s> : null}
            </span>
          ) : null}
          <span className="ath-go">{m.theme.details}</span>
        </span>
      </span>
    </>
  );

  return poster.href ? (
    <SmartLink href={poster.href} className="ath-course" data-academyos-block={poster.block}>
      {body}
    </SmartLink>
  ) : (
    <article className="ath-course" data-academyos-block={poster.block}>
      {body}
    </article>
  );
}
