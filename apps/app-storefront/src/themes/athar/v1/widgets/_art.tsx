import { SafeImage } from '@/components/SafeImage';
import { cx } from './_shared';

export function hashOf(seed: string): number {
  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 33 + seed.charCodeAt(index)) >>> 0;
  return hash;
}

const TONES = [
  ['var(--atr-p1)', 'var(--atr-p2)', 'var(--atr-p1)'],
  ['var(--atr-p2)', 'var(--atr-p1)', 'var(--atr-p3)'],
  ['var(--atr-p3)', 'var(--atr-p1)', 'var(--atr-p2)'],
  ['var(--atr-p2)', 'var(--atr-p3)', 'var(--atr-p2)'],
];
const GROUNDS = ['var(--atr-tint)', 'var(--atr-tint2)', 'var(--atr-tint3)'];

export function Art({ seed, className }: { seed: string; className?: string }) {
  const hash = hashOf(seed);
  const pick = (shift: number) => ((hash >>> shift) % 100) / 100;
  const id = `atr-${hash.toString(36)}`;
  const tones = TONES[hash % TONES.length];
  const count = 3 + ((hash >>> 5) % 3);
  const width = 300 / count;
  const tilt = 10 + 12 * pick(7);

  return (
    <svg className={cx('atr-art', className)} viewBox="0 0 400 275" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {tones.map((color, index) => (
          <linearGradient key={index} id={`${id}-${index}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity=".35" />
          </linearGradient>
        ))}
      </defs>
      <rect width="400" height="275" fill={GROUNDS[(hash >>> 3) % GROUNDS.length]} />
      <g transform={`rotate(${tilt} 200 137)`}>
        {Array.from({ length: count }, (_, index) => {
          const height = 70 + (index + 1) * (190 / count) + 40 * pick(index * 3 + 1);
          return (
            <rect key={index} x={42 + index * (width + 8)} y={272 - height} width={width} height={height + 90} rx={width / 2} fill={`url(#${id}-${index % 3})`} />
          );
        })}
      </g>
    </svg>
  );
}

export function Media({
  src,
  alt,
  seed,
  width,
  height,
  priority,
  sizes,
}: {
  src?: string | null;
  alt: string;
  seed: string;
  width: number;
  height: number;
  priority?: boolean;
  sizes?: string;
}) {
  return <SafeImage src={src} alt={alt} width={width} height={height} priority={priority} sizes={sizes} className="atr-art" fallback={<Art seed={seed} />} />;
}

export function Capsule({ src, slot, priority }: { src?: string | null; slot: 1 | 2 | 3; priority?: boolean }) {
  return (
    <span className={`ath-cap ath-cap--${slot}`} aria-hidden="true">
      {src ? <SafeImage src={src} alt="" width={420} height={640} priority={priority} sizes="(max-width: 760px) 34vw, 280px" fallback={null} /> : null}
    </span>
  );
}

export function Seal({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="atr-seal">
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
