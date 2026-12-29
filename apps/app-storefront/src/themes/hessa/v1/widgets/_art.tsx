import type { CSSProperties, ReactNode } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { cx } from './_shared';

export function hashOf(seed: string): number {
  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 33 + seed.charCodeAt(index)) >>> 0;
  return hash;
}

const SUBJECT_SPIN = [0, 52, -52, 150, 100, -105];

export function subject(key: number | string): CSSProperties {
  const index = typeof key === 'number' ? key : hashOf(key);
  return { '--sj': SUBJECT_SPIN[index % SUBJECT_SPIN.length] } as CSSProperties;
}

export const latinDigits = (value: string) => value.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

const glyphOf = (title: string) => (title.trim().replace(/^\u0627\u0644/, '').trim().charAt(0) || '·').toUpperCase();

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
  const hash = hashOf(title);
  const glyph = glyphOf(title);
  const art = (
    <>
      <span className="hsd-cover__art hsd-timegrid hsd-timegrid--light" aria-hidden="true" />
      <span className="hsd-cover__sub" aria-hidden="true">
        {[62, 40, 78].map((width, index) => (
          <i key={index} style={{ inlineSize: `${width - ((hash >> index) % 3) * 10}px` }} />
        ))}
      </span>
      <span className="hsd-cover__glyph" aria-hidden="true">
        {glyph}
        <i>{glyph}</i>
      </span>
    </>
  );

  return (
    <span className={cx('hsd-cover', className)} style={subject(title)}>
      {src ? (
        <SafeImage src={src} alt="" width={640} height={400} priority={priority} sizes={sizes} style={{ objectPosition: position ?? '50% 30%' }} fallback={art} />
      ) : (
        art
      )}
      {children}
    </span>
  );
}

const SEAL_PATH = (() => {
  const points: string[] = [];
  const teeth = 16;
  for (let index = 0; index < teeth * 2; index += 1) {
    const angle = (index / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const radius = index % 2 ? 0.5 - 0.075 : 0.5;
    points.push(`${(50 + Math.cos(angle) * radius * 84).toFixed(2)} ${(50 + Math.sin(angle) * radius * 84).toFixed(2)}`);
  }
  return `M${points.join('L')}Z`;
})();

export type SealTone = 'sun' | 'p' | 'white';

export function Seal({
  big,
  small,
  tone = 'sun',
  size,
  rotate,
  className,
  style,
}: {
  big: ReactNode;
  small?: ReactNode;
  tone?: SealTone;
  size?: number;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const fill = tone === 'sun' ? 'var(--sun)' : tone === 'p' ? 'var(--p)' : '#fff';
  const long = typeof big === 'string' && [...big].length > 5;
  return (
    <span
      className={cx('hsd-seal', `hsd-seal--${tone}`, long && 'hsd-seal--long', className)}
      style={{ ...(size ? { '--sz': `${size}px` } : {}), ...(rotate !== undefined ? { '--rot': `${rotate}deg` } : {}), ...style } as CSSProperties}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={SEAL_PATH} fill="#fff" stroke="#fff" strokeWidth="13" strokeLinejoin="round" />
        <path d={SEAL_PATH} fill={fill} stroke={fill} strokeWidth="5" strokeLinejoin="round" />
        {tone === 'white' ? null : <circle cx="50" cy="50" r="33" fill="none" className="hsd-seal__ring" strokeWidth="1" strokeDasharray="2 3" />}
      </svg>
      <span className="hsd-seal__in">
        <b>{big}</b>
        {small ? <small>{small}</small> : null}
      </span>
    </span>
  );
}

export function Slots({ total, done, now, large, className }: { total: number; done: number; now?: number; large?: boolean; className?: string }) {
  const count = Math.max(1, Math.min(24, Math.round(total) || 1));
  const scale = total > 24 ? count / total : 1;
  const filled = Math.round(done * scale);
  const current = now === undefined ? undefined : Math.min(count - 1, Math.round(now * scale));
  return (
    <span className={cx('hsd-slots', large && 'hsd-slots--lg', className)} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i key={index} className={cx(index < filled && 'on', index === current && 'now') || undefined} />
      ))}
    </span>
  );
}

export function SlotsPercent({ percent, total = 12, large }: { percent: number; total?: number; large?: boolean }) {
  const value = Math.max(0, Math.min(100, percent));
  return <Slots total={total} done={Math.round((value / 100) * total)} large={large} />;
}

export function Bell({ live, className }: { live?: boolean; className?: string }) {
  return <span className={cx('hsd-bell', live && 'hsd-bell--red', className)} aria-hidden="true" />;
}

export function Mark() {
  return (
    <i className="hsd-mark" aria-hidden="true">
      <b />
      <b />
      <b />
    </i>
  );
}

export function Medal({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="hsa-seal">
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
