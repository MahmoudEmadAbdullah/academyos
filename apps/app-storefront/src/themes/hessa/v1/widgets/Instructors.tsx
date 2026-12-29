import { SmartLink } from '@/components/SmartLink';
import { editableBlockId, instructorBlocks, tutorHref } from '@/lib/instructor-types';
import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { subject } from './_art';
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
}

export function Instructors({ section, settings, blocks: manual }: WidgetProps<InstructorsSettings>) {
  const blocks = instructorBlocks(section, manual);
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<More label={settings.buttonLabel} href={settings.buttonHref} />} />
      <div className="hsd-teachers">
        {blocks.map((block, index) => {
          const tutor = block.settings as InstructorBlock;
          return (
            <article key={block.id} data-academyos-block={editableBlockId(block)} className="hsd-teacher" style={{ ...subject(index), '--deg': `${200 + (index % 6) * 25}deg` } as React.CSSProperties}>
              {tutorHref(tutor) ? <SmartLink href={tutorHref(tutor)!} className="sc-tutor-cover" aria-label={tutor.name ?? ''} /> : null}
              <span className="hsd-teacher__pic">
                <SafeImage src={tutor.image} alt={tutor.name ?? ''} width={192} height={192} sizes="96px" fallback={<b>{(tutor.name ?? '·').trim().replace(/^[\u0623\u062F\u0645]\.\s*/, '').charAt(0)}</b>} />
              </span>
              {tutor.name ? <h3>{tutor.name}</h3> : null}
              {tutor.role ? <span>{tutor.role}</span> : null}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
