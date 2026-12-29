import { getMessages } from '@/lib/i18n';
import { liveCategories } from '@/lib/category-types';
import type { WidgetProps } from '@/types/theme';
import { CategoryBoard } from '@/views/catalog/CategoryParts';
import { Action, Heading, Section } from './_shared';

interface CourseCategoriesSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  layout?: string;
  openStage?: string;
  showCount?: boolean;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function CourseCategories({ section, settings, platform }: WidgetProps<CourseCategoriesSettings>) {
  const groups = liveCategories(section.resolved);
  if (!groups.length) return null;
  const m = getMessages(platform.locale);

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" arrow />}
      />
      <CategoryBoard id={section.id} groups={groups} layout={settings.layout} openStage={settings.openStage} showCount={settings.showCount} m={m} locale={platform.locale} />
    </Section>
  );
}
