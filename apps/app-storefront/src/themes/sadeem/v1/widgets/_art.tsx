import type { CSSProperties } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { cx } from './_shared';

export function hashOf(seed: string): number {
  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 33 + seed.charCodeAt(index)) >>> 0;
  return hash;
}

const STOPS: [string, string][] = [
  ['var(--color-primary)', 'var(--sdm-flare)'],
  ['var(--sdm-deep)', 'var(--color-primary)'],
  ['var(--sdm-flare)', 'var(--color-primary)'],
  ['var(--sdm-ice)', 'var(--color-primary)'],
  ['var(--sdm-deep)', 'var(--sdm-flare)'],
];

const INK = 'rgb(255 255 255 / 58%)';

const KINDS: ((pick: (shift: number) => number, id: string) => React.ReactNode)[] = [
  (pick) =>
    Array.from({ length: 16 }, (_, i) => {
      const y = 30 + i * 17;
      const lift = 22 + 26 * pick(i % 9);
      const bend = 60 + 90 * pick(4);
      return (
        <path
          key={i}
          d={`M-10 ${y} C ${bend} ${y - lift}, ${bend + 120} ${y + lift}, 210 ${y} S 340 ${y - lift}, 410 ${y + lift / 2}`}
          fill="none"
          stroke={INK}
          strokeOpacity={0.25 + i / 22}
        />
      );
    }),
  (pick, id) => {
    const x = 120 + 150 * pick(2);
    return (
      <>
        <polygon points={`${x},30 ${x + 120},260 ${x - 120},260`} fill="rgb(255 255 255 / 14%)" />
        <polygon points={`${x},30 ${x + 120},260 ${x + 10},260`} fill="rgb(255 255 255 / 22%)" />
        <polygon points={`${x},30 ${x + 10},260 ${x - 30},260`} fill={`url(#${id}b)`} />
        <line x1="-10" y1={150 + 60 * pick(5)} x2={x - 60} y2="160" stroke="#fff" strokeWidth="2" />
      </>
    );
  },
  (pick) => {
    const cx = 90 + 220 * pick(1);
    const cy = 70 + 160 * pick(6);
    return (
      <>
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} cx={cx} cy={cy} r={18 + i * 24} fill="none" stroke={INK} strokeWidth={i % 3 ? 1 : 2} strokeOpacity={1 - i / 13} />
        ))}
        <circle cx={cx} cy={cy} r="14" fill="#fff" />
      </>
    );
  },
  (pick) =>
    Array.from({ length: 6 }, (_, i) => {
      const y = 90 + i * 40;
      const lift = 34 * (1 + pick(i));
      return (
        <path
          key={i}
          d={`M-10 ${y} C 80 ${y - lift}, 170 ${y + lift}, 260 ${y - 8} S 370 ${y + lift / 2}, 410 ${y} V 310 H -10 Z`}
          fill={`rgb(8 6 20 / ${0.08 + i * 0.07})`}
        />
      );
    }),
  (pick) => {
    const cx = 40 + 320 * pick(3);
    return Array.from({ length: 34 }, (_, i) => {
      const angle = -3.05 + i * 0.09;
      return <line key={i} x1={cx} y1="310" x2={cx + Math.cos(angle) * 460} y2={310 + Math.sin(angle) * 460} stroke={INK} strokeWidth=".8" strokeOpacity={0.2 + (i % 5) / 7} />;
    });
  },
];

export function Art({ seed }: { seed: string }) {
  const hash = hashOf(seed);
  const id = `sdma${hash.toString(36)}`;
  const pick = (shift: number) => ((hash >>> shift) % 100) / 100;
  const [from, to] = STOPS[(hash >>> 3) % STOPS.length];

  return (
    <svg className="sdm-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: from }} />
          <stop offset="1" style={{ stopColor: to }} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--sdm-flare)' }} />
          <stop offset=".5" stopColor="#ffe27a" />
          <stop offset="1" style={{ stopColor: 'var(--sdm-ice)' }} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      {KINDS[hash % KINDS.length](pick, id)}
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
  alt?: string;
  seed: string;
  width: number;
  height: number;
  priority?: boolean;
  sizes?: string;
}) {
  if (!src) return <Art seed={seed} />;
  return <SafeImage src={src} alt={alt ?? ''} width={width} height={height} className="sdm-art" priority={priority} sizes={sizes} fallback={<Art seed={seed} />} />;
}

const MAX_STARS = 24;

const starPath = (radius: number): string => {
  const near = radius * 0.18;
  return `M0 ${-radius} Q ${near} ${-near} ${radius} 0 Q ${near} ${near} 0 ${radius} Q ${-near} ${near} ${-radius} 0 Q ${-near} ${-near} 0 ${-radius}Z`;
};

export function Constellation({
  total,
  done,
  height = 100,
  label,
  className,
  style,
}: {
  total: number;
  done: number;
  height?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  if (total < 1) return null;
  const stars = Math.min(total, MAX_STARS);
  const lit = total > MAX_STARS ? Math.round((done / total) * stars) : done;
  const width = 800;
  const points = Array.from({ length: stars }, (_, i) => [24 + i * ((width - 48) / Math.max(stars - 1, 1)), height / 2 + Math.sin(i * 1.7) * (height / 2 - 16)]);

  return (
    <svg className={cx('sdm-con', className)} style={style} viewBox={`0 0 ${width} ${height}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {points.slice(1).map((point, i) => (
        <line key={i} className={i + 1 < lit ? 'sdm-con__edge sdm-con__edge--done' : 'sdm-con__edge'} x1={points[i][0]} y1={points[i][1]} x2={point[0]} y2={point[1]} />
      ))}
      {points.map((point, i) => {
        const on = i < lit;
        const now = i === lit;
        return <path key={i} className={on ? 'sdm-con__star sdm-con__star--done' : now ? 'sdm-con__star sdm-con__star--now' : 'sdm-con__star'} transform={`translate(${point[0]} ${point[1]})`} d={starPath(now ? 8 : on ? 6 : 4)} />;
      })}
    </svg>
  );
}

export function Seal({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="sdm-seal">
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
