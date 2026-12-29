import Link from 'next/link';
import { SafeImage } from '@/components/SafeImage';
import { AuthPanel } from '@/app/account/auth-panel';
import type { CourseCard } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Seal } from './Hero';
import { Eyebrow, Marked } from './_shared';
import { formatFor, getMessages } from '@/lib/i18n';

interface AuthFormSettings {
  variant?: string;
  title?: string;
  subtitle?: string;
  codeTitle?: string;
  submitLabel?: string;
  image?: string;
  accent?: string;
  align?: string;
  askName?: boolean;
  hint?: string;
  showcaseBadge?: string;
  showcaseTitle?: string;
  showcaseText?: string;
  featureKicker?: string;
  featureName?: string;
  sealTitle?: string;
  sealText?: string;
  rating?: number;
  ratingText?: string;
  proofText?: string;
  helpText?: string;
  helpLabel?: string;
  helpHref?: string;
}

export function AuthForm({ section, settings, platform }: WidgetProps<AuthFormSettings>) {
  const variant = settings.variant ?? 'card';
  const accent = settings.accent ?? 'primary';
  const align = settings.align ?? 'center';

  const form = (
    <AuthPanel
      title={settings.title}
      subtitle={settings.subtitle}
      codeTitle={settings.codeTitle}
      submitLabel={settings.submitLabel}
      hint={settings.hint}
      askName={settings.askName !== false}
      align={align}
    />
  );

  if (variant === 'showcase') {
    const course = ((section.resolved?.featuredCourse as CourseCard[] | undefined) ?? [])[0] ?? null;
    return <Showcase settings={settings} form={form} course={course} platformName={platform.name} locale={platform.locale} />;
  }

  if (variant === 'split' && settings.image) {
    return (
      <section className={`adw-auth adw-auth--split adw-auth--${accent}`}>
        <div className="adw-auth__media">
          <SafeImage
            src={settings.image}
            alt={settings.title ?? ''}
            width={760}
            height={960}
            fallback={null}
          />
        </div>
        <div className="adw-auth__panel">{form}</div>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className={`adw-auth adw-auth--minimal adw-auth--${accent}`}>
        <div className="adw-container adw-auth__inner">{form}</div>
      </section>
    );
  }

  return (
    <section className={`adw-auth adw-auth--card adw-auth--${accent}`}>
      <div className="adw-container adw-auth__inner">
        <div className="adw-auth__card">{form}</div>
      </div>
    </section>
  );
}

function Showcase({
  settings,
  form,
  course,
  platformName,
  locale,
}: {
  settings: AuthFormSettings;
  form: React.ReactNode;
  course: CourseCard | null;
  platformName: string;
  locale: string;
}) {
  const m = getMessages(locale);
  const f = formatFor(locale);
  const time = course ? m.common.duration(course.durationSec) : null;
  const hasPanel = settings.showcaseTitle || course;

  return (
    <section className={`adw-signin${hasPanel ? '' : ' adw-signin--solo'}`}>
      <div className="adw-signin__form">
        <div className="adw-signin__form-inner">
          {form}
          {settings.helpLabel && settings.helpHref ? (
            <p className="adw-signin__help">
              {settings.helpText ? `${settings.helpText} ` : ''}
              <Link href={settings.helpHref}>{settings.helpLabel}</Link>
            </p>
          ) : null}
        </div>
        <p className="adw-signin__copy">
          {m.theme.rights(new Date().getFullYear(), platformName)}
        </p>
      </div>

      {hasPanel ? (
        <aside className="adw-signin__panel" aria-label={settings.showcaseTitle ? undefined : m.theme.aboutPlatform}>
          <div className="adw-signin__panel-inner">
            {settings.showcaseBadge ? <Eyebrow>{settings.showcaseBadge}</Eyebrow> : null}
            {settings.showcaseTitle ? (
              <h2 className="adw-signin__title">
                <Marked text={settings.showcaseTitle} />
              </h2>
            ) : null}
            {settings.showcaseText ? <p className="adw-signin__text">{settings.showcaseText}</p> : null}

            {course || settings.sealTitle || settings.rating ? (
              <div className="adw-signin__card">
                {settings.sealTitle || settings.rating ? (
                  <div className="adw-signin__card-top">
                    {settings.sealTitle ? (
                      <span className="adw-signin__seal">
                        <Seal size={22} />
                        <span>
                          <b>{settings.sealTitle}</b>
                          {settings.sealText ? <small>{settings.sealText}</small> : null}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}
                    {settings.rating ? (
                      <span className="adw-signin__rating">
                        <span aria-hidden="true">★</span>
                        <b>{f.number(settings.rating, 1)}</b>
                        {settings.ratingText ? <small>{settings.ratingText}</small> : null}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {course ? (
                  <Link href={course.href} className="adw-signin__course">
                    <span className="adw-signin__cover">
                      <SafeImage src={course.cover} alt="" width={360} height={440} fallback={null} />
                      {settings.featureKicker || settings.featureName ? (
                        <span className="adw-signin__caption">
                          {settings.featureKicker ? <small>{settings.featureKicker}</small> : null}
                          {settings.featureName ? <b>{settings.featureName}</b> : null}
                        </span>
                      ) : null}
                    </span>
                    <span className="adw-signin__course-body">
                      <b>{course.title}</b>
                      {course.description ? <small>{course.description}</small> : null}
                      <span className="adw-signin__chips">
                        {time ? <span>{time}</span> : null}
                        {course.lessons ? <span>{m.common.lessons(course.lessons)}</span> : null}
                      </span>
                    </span>
                  </Link>
                ) : null}
              </div>
            ) : null}

            {settings.proofText ? (
              <p className="adw-signin__proof">
                <Marked text={settings.proofText} />
              </p>
            ) : null}
          </div>
        </aside>
      ) : null}
    </section>
  );
}
