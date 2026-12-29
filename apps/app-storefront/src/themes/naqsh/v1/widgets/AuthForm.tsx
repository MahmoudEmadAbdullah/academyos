import { Portal } from './_art';
import { Marked } from './_shared';
import { AuthPanel } from '@/app/account/auth-panel';
import type { WidgetProps } from '@/types/theme';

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
}

export function AuthForm({ settings, platform }: WidgetProps<AuthFormSettings>) {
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
    const ltr = platform.direction === 'ltr';
    return (
      <section className="nqd-auth">
        <div className="nqd-auth__form">{form}</div>
        <Portal
          w={760}
          h={900}
          seed={63}
          rings={10}
          src={settings.image}
          position="50% 12%"
          cx={ltr ? 0.56 : 0.44}
          rx={0.53}
          ry={0.43}
          core={settings.image ? 0.5 : 0.3}
          drift={[ltr ? 0.06 : -0.06, 0.02]}
          depth={2}
          orbit={4}
          ball={!settings.image}
          points={48}
          priority
          sizes="(max-width: 760px) 100vw, 50vw"
        />
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className={`nqs-auth nqs-auth--minimal nqs-auth--${accent}`}>
        <div className="nqs-container nqs-auth__inner">{form}</div>
      </section>
    );
  }

  return (
    <section className={`nqs-auth nqs-auth--card nqs-auth--${accent}`}>
      <div className="nqs-container nqs-auth__inner">
        <div className="nqs-auth__card">{form}</div>
      </div>
    </section>
  );
}
