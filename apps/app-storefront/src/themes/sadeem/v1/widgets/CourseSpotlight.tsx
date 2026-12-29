import { SmartLink } from '@/components/SmartLink';
import { formatFor, getMessages } from '@/lib/i18n';
import { excerpt } from '@/components/FormattedText';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Media } from './_art';
import { Eyebrow } from './_shared';

interface SpotlightSettings {
  eyebrow?: string;
  buttonLabel?: string;
}

export function CourseSpotlight({ section, settings, platform }: WidgetProps<SpotlightSettings>) {
  const course = (section.resolved?.courses as CourseCard[] | undefined)?.[0];
  if (!course) return null;
  const m = getMessages(platform.locale);
  const f = formatFor(platform.locale);

  return (
    <section className="sdm-section sdm-section--tight">
      <div className="sdm-container">
        <article className="sdm-spot">
          <div className="sdm-spot__art">
            <Media src={course.cover} alt="" seed={`course-${course.title}`} width={760} height={520} sizes="(max-width: 980px) 100vw, 640px" />
          </div>
          <div className="sdm-spot__copy">
            {settings.eyebrow ? <Eyebrow>{settings.eyebrow}</Eyebrow> : null}
            <h3>{course.title}</h3>
            {course.description ? <p>{excerpt(course.description)}</p> : null}
            <ul className="sdm-spot__facts">
              {course.lessons ? <li>{m.common.lessons(course.lessons)}</li> : null}
              {course.rating?.average ? <li>★ {f.number(course.rating.average, 1)}</li> : null}
              {course.certificate ? <li>{m.course.withCertificate}</li> : null}
            </ul>
            <SmartLink href={course.href} className="sdm-btn sdm-btn--primary">
              {settings.buttonLabel || m.course.start}
            </SmartLink>
          </div>
        </article>
      </div>
    </section>
  );
}
