import { categoryLinks } from '@/lib/category-types';
import { excerpt } from '@/components/FormattedText';
import { SmartLink } from '@/components/SmartLink';
import { getMessages } from '@/lib/i18n';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Poster, toPoster } from './_catalog';
import { Action, Heading, Section } from './_shared';

interface PostersSettings {
  chipSource?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function CoursePosters({ section, settings, blocks, platform }: WidgetProps<PostersSettings>) {
  const courses = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  if (!courses.length) return null;
  const m = getMessages(platform.locale);
  const scale = catalogScale(platform.catalogSize);
  const chips = categoryLinks(section.resolved, blocks, { source: settings.chipSource, type: 'chip' });
  const posters = courses.slice(0, 8).map((course) => toPoster(course, platform));

  const tabs = chips.length ? (
    <nav className="nqd-seg" aria-label={m.common.courses}>
      <SmartLink href="/courses" aria-current="true">
        {m.theme.filterAll}
      </SmartLink>
      {chips.map((chip) => (
        <SmartLink key={chip.id} href={chip.href} data-academyos-block={chip.block}>
          {chip.label}
        </SmartLink>
      ))}
    </nav>
  ) : null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={tabs} />
      {scale === 'cards' ? (
        <div className="nqd-grid nqd-grid--2">
          <div className="nqd-grid__lead">
            <Poster poster={posters[0]} platform={platform} wide lead={courses[0].description ? excerpt(courses[0].description) : undefined} />
          </div>
          {posters.slice(1).map((poster) => (
            <Poster key={poster.id} poster={poster} platform={platform} />
          ))}
        </div>
      ) : (
        <div className="nqd-grid">
          {posters.map((poster) => (
            <Poster key={poster.id} poster={poster} platform={platform} />
          ))}
        </div>
      )}
      {settings.buttonLabel ? (
        <div className="nqd-center">
          <Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />
        </div>
      ) : null}
    </Section>
  );
}
