import { AuthPanel } from '@/app/account/auth-panel';
import { SafeImage } from '@/components/SafeImage';
import type { WidgetProps } from '@/types/theme';
import { Cover, isPlaceholder } from './_art';
import { cx } from './_shared';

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

export function AuthForm({ settings, section }: WidgetProps<AuthFormSettings>) {
  const variant = settings.variant ?? 'card';
  const accent = ['primary', 'surface', 'ink'].includes(settings.accent ?? '') ? settings.accent : 'primary';

  const form = (
    <AuthPanel
      title={settings.title}
      subtitle={settings.subtitle}
      codeTitle={settings.codeTitle}
      submitLabel={settings.submitLabel}
      hint={settings.hint}
      askName={settings.askName !== false}
      align={settings.align ?? 'center'}
    />
  );

  if (variant === 'split') {
    const image = settings.image && !isPlaceholder(settings.image) ? settings.image : null;
    return (
      <section className={cx('rwq-auth rwq-auth--split', `rwq-auth--${accent}`)}>
        <div className="rwq-auth__form">
          <div className="rwq-auth__box">{form}</div>
        </div>
        <div className="rwq-auth__panel" aria-hidden="true">
          {image ? (
            <SafeImage src={image} alt="" width={900} height={1100} className="rwq-art" fallback={<Scene seed={section.id} />} priority />
          ) : (
            <Scene seed={section.id} />
          )}
        </div>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className="rwq-auth rwq-auth--minimal">
        <div className="rwq-container rwq-auth__inner">
          <div className="rwq-auth__box">{form}</div>
        </div>
      </section>
    );
  }

  return (
    <section className={cx('rwq-auth rwq-auth--card', `rwq-auth--${accent}`)}>
      <div className="rwq-auth__paper" aria-hidden="true" />
      <div className="rwq-glow rwq-auth__glow" aria-hidden="true" />
      <div className="rwq-container rwq-auth__inner">
        <div className="rwq-auth__card">{form}</div>
      </div>
    </section>
  );
}

function Scene({ seed }: { seed: string }) {
  return (
    <div className="rwq-scene">
      <div className="rwq-glow rwq-scene__glow" />
      <div className="rwq-scene__card rwq-scene__card--a">
        <Cover seed={`${seed}-a`} />
        <span className="rwq-scene__lines">
          <i />
          <i />
        </span>
      </div>
      <div className="rwq-scene__card rwq-scene__card--b">
        <Cover seed={`${seed}-bb`} />
        <span className="rwq-scene__lines">
          <i />
          <i />
        </span>
      </div>
      <div className="rwq-scene__card rwq-scene__card--c">
        <Cover seed={`${seed}-ccc`} />
        <span className="rwq-scene__lines">
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
