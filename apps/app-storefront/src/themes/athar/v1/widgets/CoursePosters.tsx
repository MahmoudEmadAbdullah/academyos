import { getMessages } from '@/lib/i18n';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { PosterFilter } from './PosterFilter';
import { Poster, toPoster } from './_catalog';
import { Action, Heading, Section } from './_shared';

interface PostersSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function CoursePosters({ section, settings, platform }: WidgetProps<PostersSettings>) {
  const courses = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  if (!courses.length) return null;
  const m = getMessages(platform.locale);

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />} />
      <PosterFilter
        big={catalogScale(platform.catalogSize) === 'cards'}
        labels={{ all: m.theme.filterAll, certificate: m.course.withCertificate, top: m.theme.filterTop }}
        items={courses.map((course) => ({
          id: course.id,
          certificate: Boolean(course.certificate),
          rating: course.rating?.average ?? 0,
          node: <Poster poster={toPoster(course, platform)} platform={platform} />,
        }))}
      />
    </Section>
  );
}
