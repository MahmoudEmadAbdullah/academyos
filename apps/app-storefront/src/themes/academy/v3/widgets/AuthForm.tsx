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
      <section className={cx('acd-auth acd-auth--split', `acd-auth--${accent}`)}>
        <div className="acd-auth__form">
          <div className="acd-auth__box">{form}</div>
        </div>
        <div className="acd-auth__panel" aria-hidden="true">
          {image ? (
            <SafeImage src={image} alt="" width={900} height={1100} className="acd-art" fallback={<Scene seed={section.id} />} priority />
          ) : (
            <Scene seed={section.id} />
          )}
        </div>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className="acd-auth acd-auth--minimal">
        <div className="acd-container acd-auth__inner">
          <div className="acd-auth__box">{form}</div>
        </div>
      </section>
    );
  }

  return (
    <section className={cx('acd-auth acd-auth--card', `acd-auth--${accent}`)}>
      <div className="acd-auth__paper" aria-hidden="true" />
      <div className="acd-glow acd-auth__glow" aria-hidden="true" />
      <div className="acd-container acd-auth__inner">
        <div className="acd-auth__card">{form}</div>
      </div>
    </section>
  );
}

function Scene({ seed }: { seed: string }) {
  return (
    <div className="acd-scene">
      <div className="acd-glow acd-scene__glow" />
      <div className="acd-scene__card acd-scene__card--a">
        <Cover seed={`${seed}-a`} />
        <span className="acd-scene__lines">
          <i />
          <i />
        </span>
      </div>
      <div className="acd-scene__card acd-scene__card--b">
        <Cover seed={`${seed}-bb`} />
        <span className="acd-scene__lines">
          <i />
          <i />
        </span>
      </div>
      <div className="acd-scene__card acd-scene__card--c">
        <Cover seed={`${seed}-ccc`} />
        <span className="acd-scene__lines">
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
