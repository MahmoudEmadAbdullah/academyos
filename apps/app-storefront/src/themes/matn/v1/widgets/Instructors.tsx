import { SmartLink } from '@/components/SmartLink';
import { editableBlockId, instructorBlocks, tutorHref } from '@/lib/instructor-types';
import { SafeImage } from '@/components/SafeImage';
import { formatFor, getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Heading, More, Section } from './_shared';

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
  field?: string;
  rating?: number;
  courses?: number;
}

export function Instructors({ section, settings, blocks: manual, platform }: WidgetProps<InstructorsSettings>) {
  const blocks = instructorBlocks(section, manual);
  if (!blocks.length) return null;
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<More label={settings.buttonLabel} href={settings.buttonHref} />} />
      <div className="mtd-tutors">
        {blocks.map((block) => {
          const tutor = block.settings as InstructorBlock;
          return (
            <article key={block.id} data-academyos-block={editableBlockId(block)} className="mtd-tutor">
              {tutorHref(tutor) ? <SmartLink href={tutorHref(tutor)!} className="sc-tutor-cover" aria-label={tutor.name ?? ''} /> : null}
              <figure className="mtd-tutor__img">
                <SafeImage src={tutor.image} alt={tutor.name ?? ''} width={480} height={640} sizes="(max-width: 760px) 46vw, 280px" fallback={<span className="mtd-titlepage"><b>{tutor.name}</b></span>} />
                <figcaption>
                  {tutor.name ? <b>{tutor.name}</b> : null}
                  {tutor.role ? <span>{tutor.role}</span> : null}
                </figcaption>
              </figure>
              {tutor.field || tutor.courses || tutor.rating ? (
                <p className="mtd-tutor__meta">
                  <b>{tutor.field ?? ''}</b>
                  <span>
                    {tutor.courses ? m.theme.tutorPrograms(tutor.courses) : ''}
                    {tutor.courses && tutor.rating ? m.common.sep : ''}
                    {tutor.rating ? `★ ${f.number(tutor.rating, 1)}` : ''}
                  </span>
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
