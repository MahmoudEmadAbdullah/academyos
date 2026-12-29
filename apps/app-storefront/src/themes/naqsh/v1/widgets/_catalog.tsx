import { CardTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { cardPrice } from '@/lib/live-price';
import type { CourseCard, PlatformSummary } from '@/types/platform';
import { Icon } from './_icons';
import { Cover } from './_art';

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

export function Poster({ poster, platform, wide, lead }: { poster: PosterData; platform: PlatformSummary; wide?: boolean; lead?: string }) {
  const f = formatFor(platform.locale);
  const m = getMessages(platform.locale);
  const body = (
    <>
      <span className="nqd-cover">
        <Cover src={poster.cover} seed={`course-${poster.title}`} sizes={wide ? '(max-width: 760px) 90vw, 560px' : '(max-width: 760px) 46vw, 300px'} />
        {poster.badge ? <span className="nqd-course__tag">{poster.badge}</span> : null}
      </span>
      <span className="nqd-course__body">
        <span className="nqd-course__title">{poster.title}</span>
        {poster.tutor ? <CardTutor tutor={poster.tutor} caption={getMessages(platform.locale).instructors.cardCaption} className="nqd-course__by" /> : null}
        {wide && lead ? <span className="nqd-course__lead">{lead}</span> : null}
        <span className="nqd-course__meta">
          {poster.rating ? <span>★ {f.number(poster.rating, 1)}</span> : null}
          {poster.count ? <span>{poster.count}</span> : null}
        </span>
        {poster.price ? (
          <span className="nqd-course__foot">
            <span className="nqd-price" dir="auto">
              {poster.price}
              {poster.was ? <s>{poster.was}</s> : null}
            </span>
            <span className="nqd-go">
              {m.theme.details}
              <Icon name="chevron" size={13} />
            </span>
          </span>
        ) : null}
      </span>
    </>
  );
  const className = wide ? 'nqd-course nqd-course--wide' : 'nqd-course';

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
