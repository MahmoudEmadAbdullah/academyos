import { SafeImage } from '@/components/SafeImage';
import { AuthPanel } from '@/app/account/auth-panel';
import type { WidgetProps } from '@/types/theme';
import { Bell, Seal } from './_art';
import { Marked } from './_shared';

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
  sealValue?: string;
  sealLabel?: string;
  noteTag?: string;
  noteTitle?: string;
  noteText?: string;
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
      <section className="hsd-auth">
        <div className="hsd-auth__form">{form}</div>
        <div className="hsd-auth__panel" data-band="ink">
          <span className="hsd-timegrid hsd-auth__grid" aria-hidden="true" />
          <div className="hsd-auth__art">
            <span className="hsd-portrait hsd-portrait--auth">
              {settings.image ? <SafeImage src={settings.image} alt="" width={520} height={700} priority sizes="(max-width: 760px) 70vw, 380px" /> : null}
            </span>
            {settings.sealValue ? <Seal big={settings.sealValue} small={settings.sealLabel} rotate={9} size={110} className="hsd-auth__seal" /> : null}
            {settings.noteTitle ? (
              <div className="hsd-nextup hsd-nextup--auth">
                {settings.noteTag ? (
                  <p className="hsd-nextup__top">
                    <Bell />
                    {settings.noteTag}
                  </p>
                ) : null}
                <b>{settings.noteTitle}</b>
                {settings.noteText ? <small>{settings.noteText}</small> : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className={`hsa-auth hsa-auth--minimal hsa-auth--${accent}`}>
        <div className="hsa-container hsa-auth__inner">{form}</div>
      </section>
    );
  }

  return (
    <section className={`hsa-auth hsa-auth--card hsa-auth--${accent}`}>
      <div className="hsa-container hsa-auth__inner">
        <div className="hsa-auth__card">{form}</div>
      </div>
    </section>
  );
}
