import type { CSSProperties, ReactNode } from 'react';
import { SafeImage } from '@/components/SafeImage';
const cx = (...values: (string | false | null | undefined)[]): string => values.filter(Boolean).join(' ');

export function hashOf(seed: string): number {
  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 33 + seed.charCodeAt(index)) >>> 0;
  return hash;
}

export function subject(key: number | string): CSSProperties {
  void key;
  return {};
}

export const latinDigits = (value: string) => value.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

export function Cover({
  src,
  title,
  priority,
  sizes,
  position,
  children,
  className,
}: {
  src?: string | null;
  title: string;
  priority?: boolean;
  sizes?: string;
  position?: string;
  children?: ReactNode;
  className?: string;
}) {
  const page = (
    <span className="mtd-titlepage" aria-hidden="true">
      <b>{title}</b>
    </span>
  );
  return (
    <span className={cx('mtd-cover', className)}>
      {src ? <SafeImage src={src} alt="" width={640} height={480} priority={priority} sizes={sizes} style={{ objectPosition: position ?? '50% 22%' }} fallback={page} /> : page}
      {children}
    </span>
  );
}

export function Num({ value, locale, className }: { value: number | string; locale?: string; className?: string }) {
  const text = typeof value === 'number' ? new Intl.NumberFormat(locale === 'en' ? 'en' : 'ar-EG').format(value) : value;
  return (
    <span className={cx('mtd-num', className)} aria-hidden="true">
      {text}
    </span>
  );
}

export function Ribbon({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span className={cx('mtd-ribbon', className)} style={style} aria-hidden="true" />;
}

export function MarkLine({ percent, className }: { percent: number; className?: string }) {
  const value = Math.max(0, Math.min(100, percent));
  return (
    <span className={cx('mtd-mark', className)} aria-hidden="true">
      <i style={{ inlineSize: `${value}%` }} />
      <Ribbon style={{ insetInlineStart: `calc(${value}% - 7px)` }} />
    </span>
  );
}

export function Slots({ total, done, large, className }: { total: number; done: number; now?: number; large?: boolean; className?: string }) {
  return <MarkLine percent={total > 0 ? (done / total) * 100 : 0} className={cx(large && 'mtd-mark--lg', className)} />;
}

export function SlotsPercent({ percent }: { percent: number; total?: number; large?: boolean }) {
  return <MarkLine percent={percent} />;
}

export function Bell({ live, className }: { live?: boolean; className?: string }) {
  return <span className={cx('mtd-dot', live && 'mtd-dot--live', className)} aria-hidden="true" />;
}

export function Mark() {
  return <i className="mtd-brand-dot" aria-hidden="true" />;
}

export function Noted({ text }: { text: string }) {
  const parts = text.split(/(\[\^[^\]]+\]|\[[^\]]+\])/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('[^') && part.endsWith(']')) return <sup key={index} className="mtd-ref">{part.slice(2, -1)}</sup>;
        if (part.startsWith('[') && part.endsWith(']')) return <mark key={index} className="mtn-mark mtd-accent">{part.slice(1, -1)}</mark>;
        return part;
      })}
    </>
  );
}

export type SealTone = 'sun' | 'p' | 'white';

export function Seal({ big, small, size, className, style }: { big: ReactNode; small?: ReactNode; tone?: SealTone; size?: number; rotate?: number; className?: string; style?: CSSProperties }) {
  return (
    <span className={cx('mtd-seal', className)} style={{ ...(size ? { '--sz': `${size}px` } : {}), ...style } as CSSProperties}>
      <b>{big}</b>
      {small ? <small>{small}</small> : null}
    </span>
  );
}

export function Medal({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="mtn-seal">
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
