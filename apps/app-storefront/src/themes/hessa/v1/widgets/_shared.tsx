import { SmartLink } from '@/components/SmartLink';
import type { CSSProperties, ReactNode } from 'react';

export const cx = (...values: (string | false | null | undefined)[]): string =>
  values.filter(Boolean).join(' ');

const toneOf = (background?: string) => (background === 'ink' ? 'ink' : background && background !== 'default' ? 'tint' : 'default');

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
  const tone = toneOf(background);
  return (
    <section className={cx('hsa-section', `hsa-section--${tone}`, className)} data-band={tone}>
      <div className={wide ? 'hsa-wide' : 'hsa-container'}>{children}</div>
    </section>
  );
}

export function Marked({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]/g);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="hsa-mark hsd-stick">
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
  return <p className="hsa-eyebrow">{children}</p>;
}

export function Play({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.24-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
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
    <header className={cx('hsa-heading', align === 'center' && 'hsa-heading--center')}>
      <div className="hsa-heading__text">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && (
          <h2 className="hsa-heading__title">
            <Marked text={title} />
          </h2>
        )}
        {subtitle && <p className="hsa-heading__subtitle">{subtitle}</p>}
      </div>
      {aside && <div className="hsa-heading__aside">{aside}</div>}
    </header>
  );
}

export function Grid({ columns, className, children }: { columns?: number; className?: string; children: ReactNode }) {
  return (
    <div className={cx('hsa-grid', className)} style={{ '--cols': columns ?? 3 } as CSSProperties}>
      {children}
    </div>
  );
}

export function Rail({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx('hsa-rail', className)}>
      <div className="hsa-rail__track">{children}</div>
    </div>
  );
}

export function PriceText({ value }: { value?: string }) {
  const [amount, ...unit] = (value ?? '').split(/\s+/);
  return (
    <>
      {amount}
      {unit.length ? <small className="hsd-unit"> {unit.join(' ')}</small> : null}
    </>
  );
}

export function Pill({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'accent' | 'light' }) {
  return <span className={`hsa-pill hsa-pill--${tone}`}>{children}</span>;
}

export function Chevron({ size = 14 }: { size?: number }) {
  return (
    <svg className="hsd-chev" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m14 6-6 6 6 6" />
    </svg>
  );
}

export function Action({
  label,
  href,
  variant = 'primary',
  arrow,
}: {
  label?: string;
  href?: string;
  variant?: 'primary' | 'soft' | 'ghost' | 'light' | 'sun' | 'glass';
  arrow?: boolean;
}) {
  if (!label || !href) return null;
  return (
    <SmartLink className={`hsa-btn hsa-btn--${variant}`} href={href}>
      {label}
      {arrow ? <Chevron /> : null}
    </SmartLink>
  );
}

export function More({ label, href }: { label?: string; href?: string }) {
  if (!label || !href) return null;
  return (
    <SmartLink className="hsd-more" href={href}>
      {label}
      <Chevron />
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
