import { SmartLink } from '@/components/SmartLink';
import { getMessages } from '@/lib/i18n';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Art, Media } from './_art';
import { Icon } from './_icons';
import { Action, Eyebrow, Marked } from './_shared';

interface HeroSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  align?: string;
}

interface QuickLink {
  label?: string;
  href?: string;
}

const LINES = Array.from({ length: 14 }, (_, i) => `M-20 ${90 + i * 13} C 240 ${10 + i * 19}, 420 ${210 - i * 8}, 640 ${120 + i * 11} S 1020 ${40 + i * 15}, 1230 ${130 + i * 9}`);

export function Hero({ settings, blocks, section, platform }: WidgetProps<HeroSettings>) {
  const m = getMessages(platform.locale);

  if (settings.align === 'center') {
    return (
      <section className="sdm-pagehead">
        <div className="sdm-container">
          {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
          {settings.title ? (
            <h1>
              <Marked text={settings.title} />
            </h1>
          ) : null}
          {settings.subtitle ? <p>{settings.subtitle}</p> : null}
          <Action label={settings.buttonLabel} href="/courses" />
        </div>
      </section>
    );
  }

  const courses = ((section.resolved?.courses as CourseCard[] | undefined) ?? []).slice(0, 5);
  const quick = blocks.filter((block) => block.type === 'quick' && (block.settings as QuickLink).label);
  const fan = [courses[3], courses[1], courses[0], courses[2], courses[4]];

  return (
    <section className="sdm-sky">
      <i className="sdm-sky__aurora" aria-hidden="true" />
      <div className="sdm-sky__lines" aria-hidden="true">
        <svg viewBox="0 0 1200 300" preserveAspectRatio="none">
          {LINES.map((d, i) => (
            <path key={d} d={d} fill="none" stroke="#fff" strokeOpacity={0.05 + i * 0.018} />
          ))}
        </svg>
      </div>

      <div className="sdm-container sdm-sky__inner">
        {settings.badge ? <Eyebrow>{settings.badge}</Eyebrow> : null}
        {settings.title ? (
          <h1>
            <Marked text={settings.title} />
          </h1>
        ) : null}
        {settings.subtitle ? <p className="sdm-sky__lead">{settings.subtitle}</p> : null}

        <form action="/courses" method="get" role="search" className="sdm-cmd">
          <Icon name="search" size={22} />
          <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
          <button type="submit" className="sdm-btn sdm-btn--primary">
            {settings.buttonLabel || m.theme.search}
          </button>
        </form>

        {quick.length ? (
          <div className="sdm-sky__quick">
            {quick.map((block) => {
              const link = block.settings as QuickLink;
              return (
                <SmartLink key={block.id} href={link.href || '/courses'} className="sdm-chip" data-academyos-block={block.id}>
                  {link.label}
                </SmartLink>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="sdm-fan" aria-hidden={courses.length ? undefined : true}>
        {fan.map((course, index) =>
          course ? (
            <SmartLink key={course.id} href={course.href} className="sdm-fan__card" aria-label={course.title}>
              <Media src={course.cover} alt="" seed={`course-${course.title}`} width={420} height={560} priority={index === 2} sizes="(max-width: 640px) 34vw, 240px" />
            </SmartLink>
          ) : (
            <span key={index} className="sdm-fan__card">
              <Art seed={`fan-${section.id}-${index}`} />
            </span>
          ),
        )}
      </div>

      <div className="sdm-horizon" aria-hidden="true">
        <svg viewBox="0 0 1200 90" preserveAspectRatio="none">
          <path fill="currentColor" d="M0 90V54C180 8 320 80 520 50S900 0 1200 46V90Z" />
        </svg>
      </div>
    </section>
  );
}
