import { CategoryFilter } from '@/views/catalog/CategoryParts';
import type { CategoryNav } from '@/lib/category-types';
import { blockTutor } from '@/components/CardTutor';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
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
  const real = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  const nav = section.resolved?.categoryNav as CategoryNav | undefined;
  const manual = settings.source === 'manual' || (settings.source === undefined && blocks.length > 0) || !real.length;

  const posters: PosterData[] = manual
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
          note: course.badge,
          price: course.price,
        };
      })
    : real.map((course) => toPoster(course, platform));

  if (!posters.length) return null;
  const big = catalogScale(posters.length) === 'cards';

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />} />
      <CategoryFilter nav={nav} />
      <div className={big ? 'sdm-pgrid sdm-pgrid--big' : 'sdm-pgrid'}>
        {posters.map((poster) => (
          <Poster key={poster.id} poster={poster} platform={platform} />
        ))}
      </div>
    </Section>
  );
}
