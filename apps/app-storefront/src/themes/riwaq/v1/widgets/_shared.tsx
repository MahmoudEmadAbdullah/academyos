import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties, ReactNode } from 'react';

export const cx = (...values: (string | false | null | undefined)[]): string => values.filter(Boolean).join(' ');

type Background = 'default' | 'surface' | 'accent' | 'ink';

export function Section({
  background,
  className,
  id,
  children,
}: {
  background?: string;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  const tone = (['default', 'surface', 'accent', 'ink'].includes(background ?? '') ? background : 'default') as Background;

  return (
    <section id={id} className={cx('rwq-section', `rwq-section--${tone}`, className)}>
      <div className="rwq-container">{children}</div>
    </section>
  );
}

export function Marked({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]/g);

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="rwq-mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="rwq-eyebrow">{children}</p>;
}

interface HeadingProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  align?: string;
  aside?: ReactNode;
  as?: 'h1' | 'h2';
}

export function Heading({ title, subtitle, eyebrow, align, aside, as: Tag = 'h2' }: HeadingProps) {
  if (!title && !subtitle && !eyebrow) return null;

  return (
    <header className={cx('rwq-heading', align === 'center' && 'rwq-heading--center', aside ? 'rwq-heading--aside' : null)}>
      <div className="rwq-heading__text">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && (
          <Tag className="rwq-heading__title">
            <Marked text={title} />
          </Tag>
        )}
        {subtitle && <p className="rwq-heading__subtitle">{subtitle}</p>}
      </div>

      {aside && <div className="rwq-heading__aside">{aside}</div>}
    </header>
  );
}

export function Arrow({ size = 16 }: { size?: number }) {
  return (
    <svg className="rwq-arrow" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type ActionVariant = 'primary' | 'ghost' | 'ink' | 'light' | 'outline';

export function Action({
  label,
  href,
  variant = 'primary',
  arrow,
  small,
}: {
  label?: string;
  href?: string | null;
  variant?: ActionVariant;
  arrow?: boolean;
  small?: boolean;
}) {
  if (!label || !href) return null;

  return (
    <SmartLink className={cx('rwq-btn', `rwq-btn--${variant}`, small && 'rwq-btn--sm')} href={href}>
      {label}
      {arrow && <Arrow />}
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

export function Stars({ value }: { value?: number }) {
  if (typeof value !== 'number' || value <= 0) return null;
  const filled = Math.round(value);

  return (
    <span className="rwq-stars" aria-label={`${value}/5`}>
      {[0, 1, 2, 3, 4].map((index) => (
        <svg key={index} viewBox="0 0 20 20" className={cx('rwq-stars__icon', index < filled && 'is-on')} aria-hidden="true">
          <path d="M10 1.6l2.6 5.3 5.8.85-4.2 4.1 1 5.75L10 14.9l-5.2 2.7 1-5.75-4.2-4.1 5.8-.85z" />
        </svg>
      ))}
      <span className="rwq-stars__value" dir="ltr">
        {value}
      </span>
    </span>
  );
}

export function Grid({ columns, className, children }: { columns?: number | string; className?: string; children: ReactNode }) {
  return (
    <div className={cx('rwq-grid', className)} style={{ '--cols': Number(columns) || 3 } as CSSProperties}>
      {children}
    </div>
  );
}

export function readableOn(background?: string | null): string | undefined {
  const hex = background?.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return undefined;
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? 'var(--base-ink, var(--color-ink))' : '#ffffff';
}

export const initial = (name?: string | null): string => (name ?? '').trim().charAt(0) || '·';
