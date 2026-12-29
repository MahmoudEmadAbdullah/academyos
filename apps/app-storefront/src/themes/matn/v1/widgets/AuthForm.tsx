import { SafeImage } from '@/components/SafeImage';
import { AuthPanel } from '@/app/account/auth-panel';
import type { WidgetProps } from '@/types/theme';
import { Marked } from './_shared';

interface AuthFormSettings {
  variant?: string;
  title?: string;
  subtitle?: string;
  codeTitle?: string;
  submitLabel?: string;
  image?: string;
  imageSide?: string;
  accent?: string;
  align?: string;
  askName?: boolean;
  hint?: string;
  quote?: string;
  quoteBy?: string;
  quoteRole?: string;
}

export function AuthForm({ settings }: WidgetProps<AuthFormSettings>) {
  const variant = settings.variant ?? 'card';
  const accent = settings.accent ?? 'primary';
  const align = settings.align ?? 'center';

  const form = (
    <AuthPanel
      title={settings.title ? <Marked text={settings.title} /> : undefined}
      subtitle={settings.subtitle}
      codeTitle={settings.codeTitle}
      submitLabel={settings.submitLabel}
      hint={settings.hint}
      askName={settings.askName !== false}
      align={align}
    />
  );

  if (variant === 'split' || variant === 'showcase') {
    return (
      <section className="mtd-auth">
        <div className="mtd-auth__form">{form}</div>
        <div className="mtd-auth__panel" data-band="ink">
          <span className="mtd-threads mtd-threads--full" aria-hidden="true" />
          {settings.image ? (
            <div className="mtd-auth__plates" aria-hidden="true">
              <figure className="mtd-plate mtd-plate--login">
                <SafeImage src={settings.image} alt="" width={400} height={520} sizes="200px" />
              </figure>
              {settings.imageSide ? (
                <figure className="mtd-plate mtd-plate--login2">
                  <SafeImage src={settings.imageSide} alt="" width={340} height={440} sizes="170px" />
                </figure>
              ) : null}
            </div>
          ) : null}
          {settings.quote ? (
            <blockquote className="mtd-auth__quote">
              <Marked text={settings.quote} />
              {settings.quoteBy ? (
                <p className="mtd-auth__who">
                  <b>{settings.quoteBy}</b>
                  {settings.quoteRole}
                </p>
              ) : null}
            </blockquote>
          ) : null}
        </div>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className={`mtn-auth mtn-auth--minimal mtn-auth--${accent}`}>
        <div className="mtn-container mtn-auth__inner">{form}</div>
      </section>
    );
  }

  return (
    <section className={`mtn-auth mtn-auth--card mtn-auth--${accent}`}>
      <div className="mtn-container mtn-auth__inner">
        <div className="mtn-auth__card">{form}</div>
      </div>
    </section>
  );
}
