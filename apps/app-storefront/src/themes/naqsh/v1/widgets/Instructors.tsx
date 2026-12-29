import { SmartLink } from '@/components/SmartLink';
import { editableBlockId, instructorBlocks, tutorHref } from '@/lib/instructor-types';
import { formatFor, getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Portal, hashOf } from './_art';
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

const SPINS = [0, 12, -14, 24];

export function Instructors({ section, settings, blocks: manual, platform }: WidgetProps<InstructorsSettings>) {
  const blocks = instructorBlocks(section, manual);
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);
  if (!blocks.length) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" />} />
      <div className="nqd-people">
        {blocks.map((block, index) => {
          const tutor = block.settings as InstructorBlock;
          return (
            <article key={block.id} data-academyos-block={editableBlockId(block)} className="nqd-person">
              {tutorHref(tutor) ? <SmartLink href={tutorHref(tutor)!} className="sc-tutor-cover" aria-label={tutor.name ?? ''} /> : null}
              <Portal w={300} h={348} seed={hashOf(tutor.name ?? block.id)} rings={6} src={tutor.image} alt={tutor.name ?? ''} position="50% 14%" rx={0.48} ry={0.48} core={tutor.image ? 0.74 : 0.3} wobble={0.1} spin={SPINS[index % SPINS.length]} drift={[0, -0.02]} start={2} ball={!tutor.image} sizes="(max-width: 760px) 44vw, 280px" />
              <div className="nqd-person__tag">
                {tutor.name ? <h3>{tutor.name}</h3> : null}
                {tutor.role ? <p>{tutor.role}</p> : null}
                {tutor.rating || tutor.courses ? (
                  <p>
                    {tutor.rating ? `★ ${f.number(tutor.rating, 1)}` : ''}
                    {tutor.rating && tutor.courses ? m.common.sep : ''}
                    {tutor.courses ? m.theme.tutorPrograms(tutor.courses) : ''}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
