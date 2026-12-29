import { CardTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { cardPrice } from '@/lib/live-price';
import type { CourseCard, PlatformSummary } from '@/types/platform';
import { Cover, Seal, subject } from './_art';
import { Chevron, Play, cx } from './_shared';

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
  off?: number;
  price?: string;
  was?: string;
  certificate?: boolean;
}

export function toPoster(course: CourseCard, platform: PlatformSummary): PosterData {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const price = course.price ? cardPrice(course.price) : null;
  const off = price?.wasMinor ? Math.round((1 - price.amountMinor / price.wasMinor) * 100) : 0;

  return {
    id: course.id,
    href: course.href,
    title: course.title,
    tutor: courseTutor(course),
    cover: course.cover,
    rating: course.rating?.average,
    count: course.lessons ? m.common.lessons(course.lessons) : undefined,
    note: course.certificate ? m.course.withCertificate : undefined,
    off: off > 0 ? off : undefined,
    price: course.access === 'free' ? m.common.free : price && course.price ? f.money(price.amountMinor, course.price.currency) : undefined,
    was: price?.wasMinor && course.price ? f.money(price.wasMinor, course.price.currency) : undefined,
    certificate: course.certificate,
  };
}

export function Price({ value, was }: { value: string; was?: string }) {
  const [amount, ...unit] = value.split(/\s+/);
  return (
    <span className="hsd-price" dir="auto">
      {amount}
      {unit.length ? <small> {unit.join(' ')}</small> : null}
      {was ? <s>{was}</s> : null}
    </span>
  );
}

export function Poster({ poster, platform, wide, lead }: { poster: PosterData; platform: PlatformSummary; wide?: boolean; lead?: string }) {
  const f = formatFor(platform.locale);
  const m = getMessages(platform.locale);
  const body = (
    <>
      <Cover src={poster.cover} title={poster.title} sizes={wide ? '(max-width: 760px) 90vw, 600px' : '(max-width: 760px) 90vw, 300px'}>
        {poster.off ? <Seal big={m.common.percent(poster.off)} small={m.sale.badge} size={wide ? 84 : 66} rotate={10} className="hsd-cover__seal" /> : null}
      </Cover>
      <span className="hsd-course__body">
        <span className="hsd-course__title">{poster.title}</span>
        {poster.tutor ? <CardTutor tutor={poster.tutor} caption={getMessages(platform.locale).instructors.cardCaption} className="hsd-course__by" /> : null}
        {wide && lead ? <span className="hsd-course__lead">{lead}</span> : null}
        <span className="hsd-course__meta">
          {poster.rating ? <span>★ {f.number(poster.rating, 1)}</span> : null}
          {poster.count ? (
            <span>
              <Play size={11} />
              {poster.count}
            </span>
          ) : null}
        </span>
        {poster.price ? (
          <span className="hsd-course__foot">
            <Price value={poster.price} was={poster.was} />
            <span className="hsd-more">
              {m.theme.details}
              <Chevron />
            </span>
          </span>
        ) : null}
      </span>
    </>
  );
  const className = cx('hsd-course', 'hsd-period', wide && 'hsd-course--wide');

  return poster.href ? (
    <SmartLink href={poster.href} className={className} style={subject(poster.title)} data-academyos-block={poster.block}>
      {body}
    </SmartLink>
  ) : (
    <article className={className} style={subject(poster.title)} data-academyos-block={poster.block}>
      {body}
    </article>
  );
}
