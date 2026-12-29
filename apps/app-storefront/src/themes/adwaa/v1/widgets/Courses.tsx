import { CategoryFilter } from '@/views/catalog/CategoryParts';
import type { CategoryNav } from '@/lib/category-types';
import { CardTutor, blockTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties, ReactNode } from 'react';
import { formatFor, getMessages, type Format } from '@/lib/i18n';
import { SafeImage } from '@/components/SafeImage';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Action, Heading, Rail, Section } from './_shared';
import { cardPrice } from '@/lib/live-price';

interface CoursesSettings {
  source?: 'auto' | 'manual';
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
  layout?: string;
  columns?: number;
}

interface CourseBlock {
  title?: string;
  description?: string;
  image?: string;
  instructor?: string;
  duration?: string;
  lessons?: number;
  level?: string;
  price?: string;
  rating?: number;
  badge?: string;
  href?: string;
  buttonLabel?: string;
}

interface Poster {
  key: string;
  block?: string;
  href?: string;
  image?: string | null;
  title: string;
  category?: string;
  byline?: string | null;
  tutor?: CardTutorData;
  tutorCaption?: string;
  badge?: string;
  duration?: string | null;
  meta?: string;
  rating?: number;
  price?: string | null;
  was?: string | null;
}

export function Courses({ section, settings, blocks, platform }: WidgetProps<CoursesSettings>) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const real = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  const nav = section.resolved?.categoryNav as CategoryNav | undefined;
  const manual = settings.source === 'manual' || (settings.source === undefined && blocks.length > 0) || !real.length;

  const posters: Poster[] = manual
    ? blocks.map((block) => {
        const course = block.settings as CourseBlock;
        return {
          key: block.id,
          block: block.id,
          href: course.href,
          image: course.image,
          title: course.title ?? '',
          category: course.level,
          byline: course.instructor,
          tutor: blockTutor(block.settings),
          tutorCaption: m.instructors.cardCaption,
          badge: course.badge,
          duration: course.duration,
          meta: course.lessons ? m.common.lessons(course.lessons) : undefined,
          rating: course.rating,
          price: course.price,
        };
      })
    : real.map((course) => ({
        key: course.id,
        href: course.href,
        image: course.cover,
        title: course.title,
        byline: course.description,
        tutor: courseTutor(course),
        tutorCaption: m.instructors.cardCaption,
        badge: course.access === 'free' ? m.common.free : course.price && cardPrice(course.price).wasMinor ? m.sale.badge : undefined,
        duration: m.common.duration(course.durationSec),
        meta: course.lessons ? m.common.lessons(course.lessons) : undefined,
        rating: course.rating?.average ?? undefined,
        price: course.access === 'free' ? m.common.free : course.price ? f.money(cardPrice(course.price).amountMinor, course.price.currency) : null,
        was:
          course.access !== 'free' && course.price && cardPrice(course.price).wasMinor
            ? f.money(cardPrice(course.price).wasMinor!, course.price.currency)
            : null,
      }));

  const visible = posters.filter((poster) => poster.title);
  if (!visible.length) return null;

  const cards = visible.map((poster) => <PosterCard key={poster.key} poster={poster} f={f} sep={m.common.sep} />);

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />}
      />
      <CategoryFilter nav={nav} />
      {settings.layout === 'grid' ? (
        <div className="adw-posters" style={{ '--cols': settings.columns ?? 4 } as CSSProperties}>
          {cards}
        </div>
      ) : (
        <Rail className="adw-rail--posters">{cards}</Rail>
      )}
    </Section>
  );
}

function PosterCard({ poster, f, sep }: { poster: Poster; f: Format; sep: string }) {
  const body: ReactNode = (
    <>
      <SafeImage src={poster.image} alt="" width={520} height={736} className="adw-poster__image" fallback={null} />
      {(poster.badge || poster.duration) && (
        <div className="adw-poster__tags">
          {poster.badge ? <span className="adw-tag adw-tag--gold">{poster.badge}</span> : <span />}
          {poster.duration && <span className="adw-tag">{poster.duration}</span>}
        </div>
      )}
      {poster.category && <span className="adw-poster__cat">{poster.category}</span>}
      <h3 className="adw-poster__title">{poster.title}</h3>
      {poster.tutor ? (
        <CardTutor tutor={poster.tutor} caption={poster.tutorCaption ?? ''} className="adw-poster__tutor" />
      ) : (
        poster.byline && <p className="adw-poster__by">{poster.byline}</p>
      )}
      {(poster.meta || poster.price || poster.rating) && (
        <div className="adw-poster__meta">
          <span>
            {poster.rating ? (
              <>
                <span className="adw-poster__star" aria-hidden="true">
                  ★
                </span>{' '}
                {f.number(poster.rating, 1)}
                {poster.meta ? sep : ''}
              </>
            ) : null}
            {poster.meta}
          </span>
          {poster.price && (
            <b>
              {poster.was ? <s className="adw-poster__was">{poster.was}</s> : null}
              {poster.price}
            </b>
          )}
        </div>
      )}
    </>
  );

  return poster.href ? (
    <SmartLink className="adw-poster" href={poster.href} data-academyos-block={poster.block}>
      {body}
    </SmartLink>
  ) : (
    <article className="adw-poster" data-academyos-block={poster.block}>
      {body}
    </article>
  );
}
