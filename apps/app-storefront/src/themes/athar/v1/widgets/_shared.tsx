import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties, ReactNode } from 'react';

export const cx = (...values: (string | false | null | undefined)[]): string =>
  values.filter(Boolean).join(' ');

type Background = 'default' | 'surface' | 'accent' | 'ink';

export function Section({
  background,
  className,
  wide,
  children,
}: {
  background?: string;
  className?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const tone = (background ?? 'default') as Background;

  return (
    <section className={cx('atr-section', `atr-section--${tone}`, className)}>
      <div className={wide ? 'atr-wide' : 'atr-container'}>{children}</div>
    </section>
  );
}

export function Marked({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]/g);

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="atr-mark">
            {part}
            <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 9C30 3 58 12 88 7S150 3 197 8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="atr-eyebrow">
      <i aria-hidden="true" />
      {children}
    </p>
  );
}

export function Play({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.24-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z"
      />
    </svg>
  );
}

interface HeadingProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  align?: string;
  aside?: ReactNode;
}

export function Heading({ title, subtitle, eyebrow, align, aside }: HeadingProps) {
  if (!title && !subtitle && !eyebrow) return null;

  return (
    <header className={cx('atr-heading', align === 'center' && 'atr-heading--center')}>
      <div className="atr-heading__text">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && (
          <h2 className="atr-heading__title">
            <Marked text={title} />
          </h2>
        )}
        {subtitle && <p className="atr-heading__subtitle">{subtitle}</p>}
      </div>

      {aside && <div className="atr-heading__aside">{aside}</div>}
    </header>
  );
}

export function Grid({
  columns,
  className,
  children,
}: {
  columns?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx('atr-grid', className)} style={{ '--cols': columns ?? 3 } as CSSProperties}>
      {children}
    </div>
  );
}

export function Rail({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx('atr-rail', className)}>
      <div className="atr-rail__track">{children}</div>
    </div>
  );
}

export function Pill({
  children,
  tone = 'default',
}: {
  children: ReactNode;
  tone?: 'default' | 'accent' | 'light';
}) {
  return <span className={`atr-pill atr-pill--${tone}`}>{children}</span>;
}

export function Action({
  label,
  href,
  variant = 'primary',
  arrow,
}: {
  label?: string;
  href?: string;
  variant?: 'primary' | 'soft' | 'ghost' | 'light';
  arrow?: boolean;
}) {
  if (!label || !href) return null;

  return (
    <SmartLink className={`atr-btn atr-btn--${variant}`} href={href}>
      {label}
      {arrow && (
        <svg className="atr-btn__arrow" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M2 8h11M9 4l4 4-4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </SmartLink>
  );
}

export function Paragraphs({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;

  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk, index) => (
          <p key={index} className={className}>
            {chunk}
          </p>
        ))}
    </>
  );
}

export const toLines = (text?: string): string[] =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export function readableOn(background?: string | null): string | undefined {
  const hex = background?.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return undefined;
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? '#14110a' : '#ffffff';
}
