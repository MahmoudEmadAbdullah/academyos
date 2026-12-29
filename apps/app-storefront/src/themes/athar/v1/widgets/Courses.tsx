import { CategoryFilter } from '@/views/catalog/CategoryParts';
import type { CategoryNav } from '@/lib/category-types';
import { blockTutor } from '@/components/CardTutor';
import { getMessages } from '@/lib/i18n';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { PosterFilter } from './PosterFilter';
import { Poster, toPoster, type PosterData } from './_catalog';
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
  const big = catalogScale(posters.length) === 'cards';
  const grid = (
    <PosterFilter
      big={big}
      labels={{ all: m.theme.filterAll, certificate: m.course.withCertificate, top: m.theme.filterTop }}
      items={posters.map((poster) => ({
        id: poster.id,
        certificate: Boolean(poster.certificate),
        rating: poster.top,
        node: <Poster poster={poster} platform={platform} />,
      }))}
    />
  );

  if (section.id === 'store-courses') {
    return (
      <div className="atr-container ath-listing">
        <header className="ath-mehead">
          <div>
            <h1>{settings.title}</h1>
            <p>{settings.subtitle ?? m.common.courseCount(posters.length)}</p>
          </div>
        </header>
        <CategoryFilter nav={nav} />
        {grid}
      </div>
    );
  }

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />} />
      {grid}
    </Section>
  );
}
