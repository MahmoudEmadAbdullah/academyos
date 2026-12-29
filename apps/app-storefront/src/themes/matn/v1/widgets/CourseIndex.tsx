import { categoryLinks } from '@/lib/category-types';
import { SmartLink } from '@/components/SmartLink';
import { getMessages } from '@/lib/i18n';
import { catalogScale } from '@/lib/catalog-scale';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Poster, toPoster } from './_catalog';
import { Heading, More, Section } from './_shared';

interface IndexSettings {
  chipSource?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  leadKicker?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function CourseIndex({ section, settings, blocks, platform }: WidgetProps<IndexSettings>) {
  const courses = (section.resolved?.courses as CourseCard[] | undefined) ?? [];
  if (!courses.length) return null;
  const m = getMessages(platform.locale);
  const small = catalogScale(platform.catalogSize) === 'cards';
  const chips = categoryLinks(section.resolved, blocks, { source: settings.chipSource, type: 'chip' });
  const posters = courses.slice(0, 7).map((course) => toPoster(course, platform));
  const [first, ...rest] = posters;

  const aside = chips.length ? (
    <nav className="mtd-seg" aria-label={m.common.courses}>
      <SmartLink href="/courses" aria-current="true">
        {m.theme.filterAll}
      </SmartLink>
      {chips.map((chip) => (
        <SmartLink key={chip.id} href={chip.href} data-academyos-block={chip.block}>
          {chip.label}
        </SmartLink>
      ))}
    </nav>
  ) : (
    <More label={settings.buttonLabel} href={settings.buttonHref} />
  );

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={aside} />
      <div className={small ? 'mtd-cards mtd-cards--2' : 'mtd-cards'}>
        <Poster poster={first} platform={platform} lead rank={small ? undefined : 1} kicker={settings.leadKicker} />
        {rest.map((poster, index) => (
          <Poster key={poster.id} poster={poster} platform={platform} rank={small ? undefined : index + 2} />
        ))}
      </div>
      {chips.length && settings.buttonLabel ? (
        <div className="mtd-center">
          <More label={settings.buttonLabel} href={settings.buttonHref} />
        </div>
      ) : null}
    </Section>
  );
}
