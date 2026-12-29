import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { cardPrice } from '@/lib/live-price';
import type { CourseCard, PlatformSummary } from '@/types/platform';
import { Media } from './_art';

function Meta({ course, platform }: { course: CourseCard; platform: PlatformSummary }) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const average = course.rating?.average;

  return (
    <span className="rwq-meta">
      {average ? (
        <span className="rwq-rating">
          ★ {f.number(average)}
          {course.rating?.count ? ` (${f.number(course.rating.count)})` : ''}
        </span>
      ) : null}
      {course.lessons ? <span>{m.theme.lessonsPlus(course.lessons)}</span> : null}
      {course.certificate ? <span>{m.course.withCertificate}</span> : null}
    </span>
  );
}

function Price({ course, platform }: { course: CourseCard; platform: PlatformSummary }) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  if (course.access === 'free') return <span className="rwq-card__price">{m.common.free}</span>;
  if (!course.price) return null;
  const { amountMinor, wasMinor } = cardPrice(course.price);

  return (
    <span className="rwq-card__price" dir="auto">
      {f.money(amountMinor, course.price.currency)}
      {wasMinor ? <s>{f.money(wasMinor, course.price.currency)}</s> : null}
    </span>
  );
}

export function CourseRow({ course, platform }: { course: CourseCard; platform: PlatformSummary }) {
  return (
    <SmartLink href={course.href} className="rwq-item">
      <span className="rwq-item__thumb">
        <Media src={course.cover} alt="" seed={`course-${course.title}`} width={124} height={124} sizes="62px" />
      </span>
      <span className="rwq-item__body">
        <span className="rwq-item__title">{course.title}</span>
        <Meta course={course} platform={platform} />
      </span>
    </SmartLink>
  );
}

export function CourseTile({ course, platform }: { course: CourseCard; platform: PlatformSummary }) {
  return (
    <SmartLink href={course.href} className="rwq-card">
      <span className="rwq-card__cover">
        <Media src={course.cover} alt="" seed={`course-${course.title}`} width={480} height={270} sizes="(max-width: 640px) 80vw, 340px" />
      </span>
      <span className="rwq-card__title">{course.title}</span>
      <Meta course={course} platform={platform} />
      <Price course={course} platform={platform} />
    </SmartLink>
  );
}

export function distribute<T extends { id: string; picked: boolean; courses: CourseCard[] }>(groups: T[], perGroup: number): T[] {
  const seen = new Set<string>();
  const take = (group: T) =>
    group.courses.filter((course) => {
      if (seen.has(course.id)) return false;
      seen.add(course.id);
      return true;
    });

  const result = new Map<string, CourseCard[]>();
  for (const group of groups.filter((item) => item.picked)) result.set(group.id, take(group).slice(0, perGroup));
  for (const group of groups.filter((item) => !item.picked)) {
    const courses = take(group);
    courses.slice(perGroup).forEach((course) => seen.delete(course.id));
    result.set(group.id, courses.slice(0, perGroup));
  }
  return groups.map((group) => ({ ...group, courses: result.get(group.id) ?? [] }));
}
