'use client';

import { useEffect, useRef } from 'react';

export function PathBall({ path }: { path: string }) {
  const fill = useRef<SVGPathElement>(null);
  const ball = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const line = fill.current;
    const circle = ball.current;
    const box = line?.closest('svg');
    if (!line || !circle || !box) return;

    const length = line.getTotalLength();
    const place = (progress: number) => {
      const point = line.getPointAtLength(length * progress);
      circle.setAttribute('cx', String(point.x));
      circle.setAttribute('cy', String(point.y));
      line.style.strokeDasharray = `${length * progress} ${length}`;
    };

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(0.5);
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = box.getBoundingClientRect();
      place(Math.max(0.08, Math.min(1, (innerHeight * 0.85 - rect.top) / (rect.height + innerHeight * 0.45))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <path ref={fill} d={path} stroke="url(#nqd-path-fill)" strokeWidth="14" strokeLinecap="round" />
      <circle ref={ball} r="17" fill="url(#nqd-ball)" className="nqd-path__ball" />
    </>
  );
}
