import { SmartLink } from '@/components/SmartLink';
import { editableBlockId, instructorBlocks, tutorHref } from '@/lib/instructor-types';
import { SafeImage } from '@/components/SafeImage';
import { formatFor, getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Action, Heading, Section } from './_shared';

interface InstructorsSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

interface InstructorBlock {
  name?: string;
  role?: string;
  image?: string;
  rating?: number;
  courses?: number;
}

export function Instructors({ section, settings, blocks: manual, platform }: WidgetProps<InstructorsSettings>) {
  const blocks = instructorBlocks(section, manual);
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />}
      />
      <div className="sdm-people">
        {blocks.map((block) => {
          const tutor = block.settings as InstructorBlock;
          return (
            <article key={block.id} data-academyos-block={editableBlockId(block)} className="sdm-person">
              {tutorHref(tutor) ? <SmartLink href={tutorHref(tutor)!} className="sc-tutor-cover" aria-label={tutor.name ?? ''} /> : null}
              <SafeImage
                src={tutor.image}
                alt={tutor.name ?? ''}
                width={420}
                height={560}
                className="sdm-person__image"
                fallback={
                  <span className="sdm-person__initial" aria-hidden="true">
                    {(tutor.name ?? '?').trim().charAt(0)}
                  </span>
                }
              />
              {tutor.name && <h3 className="sdm-person__name">{tutor.name}</h3>}
              {tutor.role && <p className="sdm-person__role">{tutor.role}</p>}
              {(tutor.rating || tutor.courses) && (
                <p className="sdm-person__foot">
                  {tutor.rating ? (
                    <span>
                      <span aria-hidden="true">★</span> {f.number(tutor.rating, 1)}
                    </span>
                  ) : null}
                  {tutor.courses ? <span>{m.theme.tutorPrograms(tutor.courses)}</span> : null}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
