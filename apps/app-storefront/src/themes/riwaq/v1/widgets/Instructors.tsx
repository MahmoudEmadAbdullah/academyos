import { SmartLink } from '@/components/SmartLink';
import { editableBlockId, instructorBlocks, tutorHref } from '@/lib/instructor-types';
import { getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Media, isPlaceholder } from './_art';
import { Action, Heading, Section, Stars, initial } from './_shared';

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
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" arrow />}
      />

      <div className="rwq-people">
        {blocks.map((block) => {
          const tutor = block.settings as InstructorBlock;
          const generated = !tutor.image || isPlaceholder(tutor.image);

          return (
            <article key={block.id} data-academyos-block={editableBlockId(block)} className="rwq-person">
              {tutorHref(tutor) ? <SmartLink href={tutorHref(tutor)!} className="sc-tutor-cover" aria-label={tutor.name ?? ''} /> : null}
              <div className="rwq-person__photo">
                <Media src={tutor.image} alt={tutor.name ?? ''} seed={`tutor-${tutor.name ?? block.id}`} kind="portrait" width={480} height={600} />
                {generated ? (
                  <span className="rwq-person__initial" aria-hidden="true">
                    {initial(tutor.name)}
                  </span>
                ) : null}
                {tutor.courses ? <span className="rwq-chip rwq-chip--glass rwq-person__count">{m.theme.tutorCourses(tutor.courses)}</span> : null}
              </div>
              <div className="rwq-person__body">
                {tutor.name && <h3>{tutor.name}</h3>}
                {tutor.role && <p>{tutor.role}</p>}
                <Stars value={tutor.rating} />
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
