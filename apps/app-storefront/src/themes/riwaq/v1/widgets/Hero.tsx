import { SmartLink } from '@/components/SmartLink';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Media } from './_art';
import { Action, Eyebrow, Marked } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  align?: string;
}

interface QuickLink {
  label?: string;
  href?: string;
}

export function Hero({ settings, blocks, section }: WidgetProps<HeroSettings>) {
  if (settings.align === 'center') {
    return (
      <section className="rwq-page-head">
        <div className="rwq-container">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p>{settings.subtitle}</p> : null}
          <Action label={settings.buttonLabel} href={settings.buttonHref} variant="light" arrow />
        </div>
      </section>
    );
  }

  const courses = ((section.resolved?.courses as CourseCard[] | undefined) ?? []).slice(0, 3);
  const quick = blocks.filter((block) => block.type === 'quick' && (block.settings as QuickLink).label);
  const arches = [courses[1], courses[0], courses[2]];

  return (
    <section className="rwq-hero">
      <div className="rwq-container rwq-hero__inner">
        <div className="rwq-hero__copy">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p className="rwq-hero__lead">{settings.subtitle}</p> : null}
          <div className="rwq-hero__actions">
            <Action label={settings.buttonLabel} href={settings.buttonHref} arrow />
            <Action label={settings.secondaryLabel} href={settings.secondaryHref} variant="ghost" />
          </div>
          {quick.length ? (
            <div className="rwq-hero__quick">
              {quick.map((block) => {
                const link = block.settings as QuickLink;
                return (
                  <SmartLink key={block.id} href={link.href || '/courses'} data-academyos-block={block.id}>
                    {link.label}
                  </SmartLink>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="rwq-arcade" aria-hidden={courses.length ? undefined : true}>
          {arches.map((course, index) => {
            const body = (
              <>
                <Media src={course?.cover} alt="" seed={`arch-${course?.title ?? index}`} width={360} height={520} priority={index === 1} sizes="(max-width: 640px) 30vw, 200px" />
                {course ? <span className="rwq-arch__title">{course.title}</span> : null}
              </>
            );
            return course ? (
              <SmartLink key={course.id} href={course.href} className="rwq-arch">
                {body}
              </SmartLink>
            ) : (
              <span key={index} className="rwq-arch">
                {body}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
