import { CategoryFilter } from '@/views/catalog/CategoryParts';
import type { CategoryNav } from '@/lib/category-types';
import { blockTutor } from '@/components/CardTutor';
import { getMessages } from '@/lib/i18n';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Poster, toPoster, type PosterData } from './_catalog';
import { Portal, hashOf } from './_art';
import { Action, Heading, Section } from './_shared';

interface CoursesSettings {
  source?: 'auto' | 'manual';
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

interface CourseBlock {
  title?: string;
  image?: string;
  lessons?: number;
  rating?: number;
  price?: string;
  badge?: string;
  href?: string;
}

export function Courses({ section, settings, blocks, platform }: WidgetProps<CoursesSettings>) {
  const m = getMessages(platform.locale);
  const real = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  const nav = section.resolved?.categoryNav as CategoryNav | undefined;
  const manual = settings.source === 'manual' || (settings.source === undefined && blocks.length > 0) || !real.length;

  const posters: (PosterData & { top: number })[] = manual
    ? blocks.map((block) => {
        const course = block.settings as CourseBlock;
        return {
          id: block.id,
          tutor: blockTutor(block.settings),
          block: block.id,
          href: course.href,
          title: course.title ?? '',
          cover: course.image,
          rating: course.rating,
          count: course.lessons ? m.common.lessons(course.lessons) : undefined,
          certificate: Boolean(course.badge),
          price: course.price,
          top: course.rating ?? 0,
        };
      })
    : real.map((course) => ({ ...toPoster(course, platform), top: course.rating?.average ?? 0 }));

  if (!posters.length) return null;
  const grid = (
    <div className="nqd-grid">
      {posters.map((poster) => (
        <Poster key={poster.id} poster={poster} platform={platform} />
      ))}
    </div>
  );

  if (section.id === 'store-courses') {
    return (
      <>
        <PageHead title={settings.title ?? ''} lead={settings.subtitle ?? m.common.courseCount(posters.length)} />
        <div className="nqs-container nqd-listing">
          <CategoryFilter nav={nav} />
          {grid}
        </div>
      </>
    );
  }

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />} />
      {grid}
    </Section>
  );
}

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="nqd-pagehead" data-band="default">
      <Portal w={640} h={240} seed={hashOf(title)} rings={8} cx={0.06} cy={0.5} rx={0.82} ry={0.46} core={0.14} drift={[-0.1, 0]} points={36} />
      <div className="nqs-container nqd-pagehead__in">
        {children}
        <h1>{title}</h1>
        {lead ? <p>{lead}</p> : null}
      </div>
    </header>
  );
}
