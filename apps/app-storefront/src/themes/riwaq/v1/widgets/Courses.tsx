import { CategoryFilter } from '@/views/catalog/CategoryParts';
import type { CategoryNav } from '@/lib/category-types';
import { CardTutor, blockTutor, courseTutor, type CardTutorData } from '@/components/CardTutor';
import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties, ReactNode } from 'react';
import { formatFor, getMessages } from '@/lib/i18n';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Media } from './_art';
import { Icon } from './_icons';
import { Action, Arrow, Heading, Section, Stars, cx, initial } from './_shared';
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

interface CardProps {
  id: string;
  block?: string;
  href?: string;
  cover?: string | null;
  chip?: string;
  title?: string;
  description?: string | null;
  rating?: number;
  meta: ReactNode[];
  by?: string;
  tutor?: CardTutorData;
  tutorCaption?: string;
  price?: string;
  was?: string;
  action?: string;
}

export function Courses({ section, settings, blocks, platform }: WidgetProps<CoursesSettings>) {
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  const real = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  const nav = section.resolved?.categoryNav as CategoryNav | undefined;
  const manual = settings.source === 'manual' || (settings.source === undefined && blocks.length > 0) || !real.length;

  const cards: CardProps[] = manual
    ? blocks.map((block) => {
        const course = block.settings as CourseBlock;
        return {
          id: block.id,
          block: block.id,
          href: course.href,
          cover: course.image,
          chip: course.badge,
          title: course.title,
          description: course.description,
          rating: course.rating,
          meta: [
            course.lessons ? (
              <span key="l">
                <Icon name="book" size={15} />
                {m.theme.lessonsPlus(course.lessons)}
              </span>
            ) : null,
            course.duration ? (
              <span key="d">
                <Icon name="clock" size={15} />
                {course.duration}
              </span>
            ) : null,
            course.level ? <span key="v">{course.level}</span> : null,
          ].filter(Boolean),
          by: course.instructor,
          tutor: blockTutor(block.settings),
          tutorCaption: m.instructors.cardCaption,
          price: course.price,
          action: course.href ? (course.buttonLabel ?? m.theme.subscribeNow) : undefined,
        };
      })
    : real.map((course) => {
        const duration = m.common.duration(course.durationSec);
        return {
          id: course.id,
          href: course.href,
          cover: course.cover,
          chip: course.access === 'free' ? m.common.free : course.price && cardPrice(course.price).wasMinor ? m.sale.badge : undefined,
          title: course.title,
          description: course.description,
          meta: [
            course.lessons ? (
              <span key="l">
                <Icon name="book" size={15} />
                {m.common.lessons(course.lessons)}
              </span>
            ) : null,
            duration ? (
              <span key="d">
                <Icon name="clock" size={15} />
                {duration}
              </span>
            ) : null,
          ].filter(Boolean),
          rating: course.rating?.average ?? undefined,
          price:
            course.access === 'free'
              ? m.common.free
              : course.price
                ? m.theme.fromPrice(f.money(cardPrice(course.price).amountMinor, course.price.currency))
                : undefined,
          was:
            course.access !== 'free' && course.price && cardPrice(course.price).wasMinor
              ? f.money(cardPrice(course.price).wasMinor!, course.price.currency)
              : undefined,
          action: course.access === 'free' ? m.theme.startFree : m.theme.learnMore,
          tutor: courseTutor(course),
          tutorCaption: m.instructors.cardCaption,
        };
      });

  if (!cards.length) return null;

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" arrow />}
      />
      <CategoryFilter nav={nav} />

      <div
        className={cx('rwq-courses', settings.layout === 'grid' ? 'rwq-courses--grid' : 'rwq-courses--rail')}
        style={{ '--cols': Number(settings.columns) || 3 } as CSSProperties}
      >
        {cards.map((card) => (
          <Card key={card.id} {...card} />
        ))}
      </div>
    </Section>
  );
}

function Card({ id, block, href, cover, chip, title, description, rating, meta, by, tutor, tutorCaption, price, was, action }: CardProps) {
  const body = (
    <>
      <div className="rwq-course__cover">
        <Media src={cover} alt={title ?? ''} seed={`course-${title ?? id}`} width={520} height={390} sizes="(max-width: 640px) 90vw, 320px" />
        {chip ? <span className="rwq-chip rwq-chip--glass">{chip}</span> : null}
      </div>
      <div className="rwq-course__body">
        {rating ? <Stars value={rating} /> : null}
        {title ? <h3 className="rwq-course__title">{title}</h3> : null}
        {description ? <p className="rwq-course__text">{description}</p> : null}
        {meta.length ? <div className="rwq-course__meta">{meta}</div> : null}
        <div className="rwq-course__foot">
          {tutor ? (
            <CardTutor tutor={tutor} caption={tutorCaption ?? ''} className="rwq-course__by" />
          ) : by ? (
            <span className="rwq-course__by">
              <span className="rwq-avatar" aria-hidden="true">
                {initial(by)}
              </span>
              {by}
            </span>
          ) : action ? (
            <span className="rwq-course__go">
              {action}
              <Arrow size={14} />
            </span>
          ) : (
            <span />
          )}
          {price ? (
            <span className="rwq-course__price" dir="auto">
              {was ? <s className="rwq-course__was">{was}</s> : null}
              {price}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  return href ? (
    <SmartLink href={href} className="rwq-course" data-academyos-block={block}>
      {body}
    </SmartLink>
  ) : (
    <article className="rwq-course" data-academyos-block={block}>
      {body}
    </article>
  );
}
