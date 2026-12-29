import { Fragment } from 'react';
import { SECTION_ATTR } from '@academyos/preview-bridge';
import { PreviewSectionList } from './PreviewSectionList';
import type { PlatformSummary, Section, StudentSummary } from '@/types/platform';
import type { PageContext, ThemeLayout } from '@/types/theme';

interface Props {
  sections: Section[];
  theme: ThemeLayout;
  platform: PlatformSummary;
  student?: StudentSummary | null;
  preview?: boolean;
  context?: PageContext;
}

export function SectionRenderer({ sections, theme, platform, student, preview, context }: Props) {
  const elements = sections.map((section) => {
        if (!preview && !section.visible) return null;

        const Widget = theme.widgets[section.widget];

        if (!Widget) {
          if (process.env.NODE_ENV !== 'production') {
            console.warn(`[theme] ${theme.id}: مفيش widget اسمه "${section.widget}"`);
          }
          return null;
        }

        const widget = (
          <Widget
            section={section}
            settings={section.settings as never}
            blocks={section.blocks ?? []}
            platform={platform}
            student={student}
            context={context}
          />
        );

        if (!preview) return <Fragment key={section.id}>{widget}</Fragment>;

        return (
          <div
            key={section.id}
            {...{ [SECTION_ATTR]: section.id }}
            data-academyos-widget={section.widget}
            hidden={!section.visible}
          >
            {widget}
          </div>
        );
  });

  if (preview) {
    return (
      <PreviewSectionList
        items={sections
          .map((section, index) => ({ id: section.id, node: elements[index] }))
          .filter((item) => item.node !== null)}
      />
    );
  }

  return <>{elements}</>;
}
