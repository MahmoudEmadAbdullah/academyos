import type { CSSProperties, ReactNode } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { cx } from './_shared';

export function hashOf(seed: string): number {
  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 33 + seed.charCodeAt(index)) >>> 0;
  return hash;
}

const generator = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const round = (value: number) => Math.round(value * 10) / 10;

function blob(cx0: number, cy0: number, rx: number, ry: number, seed: number, ring: number, wobble: number, sq: number, count: number): string {
  const random = generator(seed);
  const waves = [2, 3, 4, 5].map((k) => [k, random() * 6.28, (0.5 + random()) / k ** 0.85]);
  const points: number[][] = [];

  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * 6.2832;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let radius = 1;
    for (const [k, phase, size] of waves) radius += wobble * size * Math.sin(k * angle + phase + ring * 0.24 * (k % 2 ? 1 : -1));
    points.push([cx0 + rx * radius * Math.sign(cos) * Math.abs(cos) ** (2 / sq), cy0 + ry * radius * Math.sign(sin) * Math.abs(sin) ** (2 / sq)]);
  }

  let path = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let index = 0; index < count; index += 1) {
    const a = points[(index - 1 + count) % count];
    const b = points[index];
    const c = points[(index + 1) % count];
    const d = points[(index + 2) % count];
    path += `C${round(b[0] + (c[0] - a[0]) / 6)} ${round(b[1] + (c[1] - a[1]) / 6)} ${round(c[0] - (d[0] - b[0]) / 6)} ${round(c[1] - (d[1] - b[1]) / 6)} ${round(c[0])} ${round(c[1])}`;
  }
  return `${path}Z`;
}

export interface PortalProps {
  w?: number;
  h?: number;
  seed: number;
  rings?: number;
  src?: string | null;
  alt?: string;
  position?: string;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  core?: number;
  drift?: [number, number];
  wobble?: number;
  sq?: number;
  spin?: number;
  start?: number;
  ball?: boolean;
  orbit?: number;
  depth?: number;
  points?: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function Portal({
  w = 400,
  h = 275,
  seed,
  rings = 6,
  src,
  alt = '',
  position = '50% 20%',
  cx: cx0 = 0.5,
  cy: cy0 = 0.5,
  rx = 0.47,
  ry = 0.46,
  core = 0.4,
  drift = [0, 0],
  wobble = 0.07,
  sq = 2,
  spin,
  start = 1,
  ball,
  orbit,
  depth,
  points = 30,
  priority,
  sizes,
  className,
  style,
  children,
}: PortalProps) {
  const ring = (index: number) => {
    const eased = (index / (rings - 1)) ** 0.9;
    return [(cx0 + drift[0] * eased) * w, (cy0 + drift[1] * eased) * h, rx * w * (1 - eased * (1 - core)), ry * h * (1 - eased * (1 - core))] as const;
  };
  const [cxIn, cyIn, rxIn, ryIn] = ring(rings - 1);
  const order = Array.from({ length: rings }, (_, index) => rings - 1 - index);
  const hole = (index: number) => {
    const [x, y, a, b] = ring(index);
    return blob(x, y, a, b, seed, index, wobble, sq, points);
  };
  const shade = (index: number) => (index === 0 ? 'var(--on)' : `var(--d${Math.round(start + ((index - 1) / Math.max(1, rings - 2)) * (7.2 - start))})`);
  const sheet = `M${-w} ${-h}H${w * 2}V${h * 2}H${-w}Z`;
  const pictureStyle: CSSProperties = {
    left: `${((cxIn - rxIn * 1.2) / w) * 100}%`,
    top: `${((cyIn - ryIn * 1.2) / h) * 100}%`,
    width: `${((rxIn * 2.4) / w) * 100}%`,
    height: `${((ryIn * 2.4) / h) * 100}%`,
    objectPosition: position,
  };

  return (
    <span
      className={cx('nqd-portal', spin !== undefined && 'nqd-spin', Boolean(depth) && 'nqd-portal--depth', className)}
      style={{ ...(spin !== undefined ? ({ '--spin': spin } as CSSProperties) : {}), ...style }}
      aria-hidden={alt ? undefined : true}
    >
      <span className="nqd-portal__core">
        {src ? (
          <SafeImage src={src} alt={alt} width={Math.round(w)} height={Math.round(h)} priority={priority} sizes={sizes} style={pictureStyle} fallback={<i className="nqd-marble" style={{ left: `${(cxIn / w) * 100}%`, top: `${((cyIn + ryIn * 0.42) / h) * 100}%` }} />} />
        ) : ball ? (
          <i className="nqd-marble" style={{ left: `${((cxIn + rxIn * 0.1) / w) * 100}%`, top: `${((cyIn + ryIn * 0.42) / h) * 100}%` }} />
        ) : null}
      </span>

      {depth ? (
        order.map((index) => (
          <svg key={index} className="nqd-portal__layer" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" style={{ '--z': round(index * depth) } as CSSProperties}>
            <path fill={shade(index)} fillRule="evenodd" stroke="rgb(255 255 255 / 30%)" strokeWidth=".7" d={`${sheet}${hole(index)}`} />
          </svg>
        ))
      ) : (
        <svg className="nqd-portal__flat" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
          {order.map((index) => (
            <path key={index} filter="url(#nqd-ring)" fill={shade(index)} fillRule="evenodd" stroke="rgb(255 255 255 / 30%)" strokeWidth=".7" d={`M-24 -24H${w + 24}V${h + 24}H-24Z${hole(index)}`} />
          ))}
        </svg>
      )}

      {orbit ? (
        <svg className="nqd-portal__orbit" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" style={{ '--z': round(orbit * (depth ?? 0)) } as CSSProperties}>
          <circle r="13" fill="url(#nqd-ball)">
            <animateMotion dur="26s" repeatCount="indefinite" path={hole(orbit)} />
          </circle>
        </svg>
      ) : null}
      {children}
    </span>
  );
}

const DRIFTS: [number, number][] = [[-0.13, 0.1], [0.13, 0.1], [0.12, -0.08], [-0.12, -0.08]];
const SPINS = [-24, 0, 20, 44];

export function Cover({ src, seed, priority, sizes, position }: { src?: string | null; seed: string; priority?: boolean; sizes?: string; position?: string }) {
  const hash = hashOf(seed);
  if (src) return <Portal seed={hash} rings={4} src={src} position={position ?? '50% 22%'} core={0.78} rx={0.49} ry={0.47} sq={4} wobble={0.03} start={3} priority={priority} sizes={sizes} />;
  return <Portal seed={hash} rings={7} core={0.22 + ((hash >>> 7) % 12) / 100} rx={0.52} ry={0.52} sq={2.6} drift={DRIFTS[(hash >>> 4) % 4]} wobble={0.1} spin={SPINS[hash % 4]} ball />;
}

export function Marble({ size, off }: { size?: 'sm' | 'lg'; off?: boolean }) {
  return <span className={cx('nqd-marble-b', size && `nqd-marble-b--${size}`, off && 'nqd-marble-b--off')} aria-hidden="true" />;
}

export function Groove({ percent, size }: { percent: number; size?: 'sm' }) {
  const value = Math.max(0, Math.min(100, percent));
  return (
    <span className="nqd-groove" aria-hidden="true">
      <i style={{ inlineSize: `calc(${value}% - 4px)` }} />
      <b style={{ insetInlineStart: `${value}%` }}>
        <Marble size={size} />
      </b>
    </span>
  );
}

export function Edge({ seed = 5 }: { seed?: number }) {
  const random = generator(seed);
  const waves = [1, 2, 3].map((k) => [k, random() * 6.28, 15 / k]);
  let path = 'M-20 -40V36';
  for (let x = 0; x <= 1440; x += 40) {
    let y = 36;
    for (const [k, phase, size] of waves) y += size * Math.sin((x / 1440) * 6.28 * k + phase);
    path += `L${x} ${round(y)}`;
  }
  return (
    <svg className="nqd-edge" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
      <path fill="var(--prev)" d={`${path}L1460 -40Z`} />
    </svg>
  );
}

export function PitWaves() {
  const paths = Array.from({ length: 8 }, (_, index) => {
    const random = generator(70 + index * 3);
    const one = random() * 6.28;
    const two = random() * 6.28;
    let path = 'M0 400';
    for (let x = 0; x <= 1440; x += 30) path += `L${x} ${round(14 + index * 42 + 18 * Math.sin((x / 1440) * 7 + one + index * 0.3) + 9 * Math.sin((x / 1440) * 17 + two))}`;
    return `${path}L1440 400Z`;
  });
  return (
    <svg className="nqd-pit__waves" viewBox="0 0 1440 360" aria-hidden="true">
      <rect width="1440" height="360" fill="var(--prev, var(--color-bg))" />
      {paths.map((path, index) => (
        <path key={index} fill={`var(--d${Math.min(8, index + 2)})`} filter="url(#nqd-wave)" stroke="rgb(255 255 255 / 28%)" strokeWidth=".7" d={path} />
      ))}
    </svg>
  );
}

export function CarveDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="nqd-ring" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" className="nqd-flood" floodOpacity=".42" />
        </filter>
        <filter id="nqd-wave" x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="-5" stdDeviation="3.5" className="nqd-flood" floodOpacity=".4" />
        </filter>
        <filter id="nqd-carve" x="-4%" y="-8%" width="108%" height="122%" colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dy="4" result="o" />
          <feGaussianBlur in="o" stdDeviation="3" result="b" />
          <feComposite in="SourceAlpha" in2="b" operator="out" result="inner" />
          <feFlood className="nqd-flood" floodOpacity=".62" />
          <feComposite in2="inner" operator="in" result="shade" />
          <feOffset in="SourceAlpha" dy="1.6" result="l" />
          <feComposite in="l" in2="SourceAlpha" operator="out" result="lip" />
          <feFlood floodColor="#fff" />
          <feComposite in2="lip" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shade" />
          </feMerge>
        </filter>
        <filter id="nqd-deboss" x="-3%" y="-10%" width="106%" height="125%" colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dy="2" result="o" />
          <feGaussianBlur in="o" stdDeviation="1.1" result="b" />
          <feComposite in="SourceAlpha" in2="b" operator="out" result="inner" />
          <feFlood floodColor="#000" floodOpacity=".34" />
          <feComposite in2="inner" operator="in" result="shade" />
          <feOffset in="SourceAlpha" dy="1.2" result="l" />
          <feComposite in="l" in2="SourceAlpha" operator="out" result="lip" />
          <feFlood floodColor="#fff" />
          <feComposite in2="lip" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shade" />
          </feMerge>
        </filter>
        <radialGradient id="nqd-ball" cx=".33" cy=".28">
          <stop offset=".07" stopColor="#fff" />
          <stop offset=".3" stopColor="var(--d3)" />
          <stop offset=".6" stopColor="var(--d5)" />
          <stop offset="1" stopColor="var(--d7)" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function Seal({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="nqs-seal">
      <path d="M24 4l4.6 3.4 5.7-.3 2 5.3 4.8 3.1-1.5 5.5 1.5 5.5-4.8 3.1-2 5.3-5.7-.3L24 38l-4.6-3.4-5.7.3-2-5.3-4.8-3.1L8.4 21l-1.5-5.5 4.8-3.1 2-5.3 5.7.3L24 4Z" />
      <path d="M17.5 21.5l4.5 4.5 8.5-9" strokeLinecap="round" />
      <path d="M17 36.5V45l7-3.5 7 3.5v-8.5" />
    </svg>
  );
}
