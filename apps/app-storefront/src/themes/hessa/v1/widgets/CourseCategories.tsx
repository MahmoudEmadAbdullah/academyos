import { liveCategories } from '@/lib/category-types';
import { getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { CategoryBoard } from '@/views/catalog/CategoryParts';
import { GradeBoard, gradeItems } from './GradePicker';
import { Heading, More, Section } from './_shared';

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

export function CourseCategories({ section, settings, blocks, platform }: WidgetProps<CourseCategoriesSettings>) {
  const groups = liveCategories(section.resolved);
  if (!groups.length) return null;
  const aside = <More label={settings.buttonLabel} href={settings.buttonHref} />;

  return (
    <Section background={settings.background ?? 'tint'}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={aside} />
      {settings.layout === 'cards' ? (
        <CategoryBoard id={section.id} groups={groups} layout="cards" showCount={settings.showCount} m={getMessages(platform.locale)} locale={platform.locale} />
      ) : (
        <GradeBoard id={section.id} grades={gradeItems(section, blocks, { showCount: settings.showCount, locale: platform.locale })} openStage={settings.openStage} />
      )}
    </Section>
  );
}
