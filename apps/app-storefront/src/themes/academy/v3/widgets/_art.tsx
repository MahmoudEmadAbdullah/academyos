import type { CSSProperties } from 'react';
import { SafeImage } from '@/components/SafeImage';

const PLACEHOLDER = /^asset:\/\/(learner|mentor|course|panel)-[a-z]+$/;

export const isPlaceholder = (src?: string | null): boolean => Boolean(src && PLACEHOLDER.test(src));

export function hashOf(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const stop = (color: string): CSSProperties => ({ stopColor: color });
const W = 'var(--color-on-primary)';
const fill = (opacity: number): { style: CSSProperties; fillOpacity: number } => ({ style: { fill: W }, fillOpacity: opacity });
const line = (opacity: number, width = 1): { style: CSSProperties; strokeOpacity: number; strokeWidth: number; fill: string } => ({
  style: { stroke: W },
  strokeOpacity: opacity,
  strokeWidth: width,
  fill: 'none',
});

const TONES: [string, string][] = [
  ['var(--color-primary)', 'var(--acd-primary-deep)'],
  ['var(--acd-primary-deep)', 'var(--color-ink)'],
  ['var(--acd-primary-glow)', 'var(--color-primary)'],
  ['var(--color-ink)', 'var(--acd-primary-deep)'],
];

export function Cover({ seed, className }: { seed: string; className?: string }) {
  const n = hashOf(seed);
  const variant = n % 4;
  const [from, to] = TONES[(n >> 2) % 4];
  const id = `acdc${n.toString(36)}`;

  return (
    <svg className={className ?? 'acd-art'} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={stop(from)} />
          <stop offset="1" style={stop(to)} />
        </linearGradient>
        <radialGradient id={`${id}r`} cx=".85" cy=".1" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}n`}>
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0" />
        </filter>
      </defs>
      <rect width="320" height="200" fill={`url(#${id}g)`} />
      <rect width="320" height="200" fill={`url(#${id}r)`} />
      {variant === 0 && (
        <>
          <circle cx="250" cy="70" r="120" {...line(0.22)} />
          <circle cx="250" cy="70" r="80" {...line(0.22)} />
          <circle cx="250" cy="70" r="40" {...fill(0.92)} />
          <rect x="34" y="150" width="120" height="7" rx="3.5" {...fill(0.85)} />
          <rect x="34" y="166" width="78" height="7" rx="3.5" {...fill(0.4)} />
        </>
      )}
      {variant === 1 && (
        <>
          {[36, 62, 48, 90, 74, 118].map((h, i) => (
            <rect key={i} x={44 + i * 40} y={176 - h} width="22" height={h} rx="4" {...fill(i === 5 ? 0.95 : 0.26)} />
          ))}
          <path d="M40 150C100 120 150 140 200 90S270 50 300 40" {...line(1, 2)} />
          <circle cx="300" cy="40" r="5" {...fill(1)} />
        </>
      )}
      {variant === 2 && (
        <>
          <path d="M0 200 160 50l160 150z" {...fill(0.14)} />
          <path d="M90 200 210 90l120 110z" {...fill(0.22)} />
          <circle cx="74" cy="64" r="26" {...fill(0.92)} />
        </>
      )}
      {variant === 3 && (
        <>
          <rect x="44" y="40" width="232" height="124" rx="12" {...line(0.3)} />
          <path d="M44 64h232" {...line(0.3)} />
          <circle cx="58" cy="52" r="3" {...fill(0.6)} />
          <circle cx="70" cy="52" r="3" {...fill(0.6)} />
          <path
            d="M118 98l-20 16 20 16M202 98l20 16-20 16M172 88l-24 56"
            {...line(1, 6)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      <rect width="320" height="200" filter={`url(#${id}n)`} />
    </svg>
  );
}

export function Portrait({ seed, className }: { seed: string; className?: string }) {
  const n = hashOf(seed);
  const variant = n % 4;
  const [from, to] = TONES[(n >> 2) % 4];
  const id = `acdp${n.toString(36)}`;

  return (
    <svg className={className ?? 'acd-art'} viewBox="0 0 280 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" style={stop(from)} />
          <stop offset="1" style={stop(to)} />
        </linearGradient>
        <filter id={`${id}n`}>
          <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .08 0" />
        </filter>
      </defs>
      <rect width="280" height="350" fill={`url(#${id}g)`} />
      {variant === 0 && (
        <>
          <circle cx="200" cy="120" r="150" {...line(0.15)} />
          <circle cx="200" cy="120" r="96" {...fill(0.1)} />
        </>
      )}
      {variant === 1 && <rect x="120" y="-30" width="200" height="220" rx="100" {...fill(0.1)} />}
      {variant === 2 && <path d="M0 0h280v150C180 190 100 110 0 150z" {...fill(0.1)} />}
      {variant === 3 && <rect x="-20" y="40" width="210" height="210" rx="50" transform="rotate(18 85 145)" {...fill(0.08)} />}
      <path d="M120 350c0-62 32-104 74-104s74 42 74 104z" {...fill(0.2)} />
      <circle cx="194" cy="196" r="40" {...fill(0.24)} />
      <rect width="280" height="350" filter={`url(#${id}n)`} />
    </svg>
  );
}

export function Media({
  src,
  alt,
  seed,
  kind = 'cover',
  width,
  height,
  priority,
  sizes,
}: {
  src?: string | null;
  alt?: string;
  seed: string;
  kind?: 'cover' | 'portrait';
  width: number;
  height: number;
  priority?: boolean;
  sizes?: string;
}) {
  const art = kind === 'portrait' ? <Portrait seed={seed} /> : <Cover seed={seed} />;
  if (!src || isPlaceholder(src)) return art;

  return (
    <SafeImage
      src={src}
      alt={alt ?? ''}
      width={width}
      height={height}
      className="acd-art"
      priority={priority}
      sizes={sizes}
      fallback={art}
    />
  );
}
