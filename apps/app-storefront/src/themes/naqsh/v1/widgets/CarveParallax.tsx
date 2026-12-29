'use client';

import { useEffect } from 'react';

export function CarveParallax() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.querySelector<HTMLElement>('.nqs-root');
    if (!root) return;

    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty('--mx', ((event.clientX / innerWidth - 0.5) * -2).toFixed(3));
        root.style.setProperty('--my', ((event.clientY / innerHeight - 0.5) * -2).toFixed(3));
      });
    };

    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
