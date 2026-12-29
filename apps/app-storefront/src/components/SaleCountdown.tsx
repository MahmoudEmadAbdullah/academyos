'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';

const parts = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86_400),
    h: Math.floor((total % 86_400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
};

export function SaleCountdown({ endsAt, compact = false }: { endsAt: string; compact?: boolean }) {
  const { m, f } = useI18n();
  const router = useRouter();
  const target = Date.parse(endsAt);
  const [left, setLeft] = useState(() => target - Date.now());
  const refreshed = useRef(false);

  useEffect(() => {
    const tick = () => {
      const remaining = target - Date.now();
      setLeft(remaining);
      if (remaining <= 0 && !refreshed.current) {
        refreshed.current = true;
        router.refresh();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [target, router]);

  if (!Number.isFinite(target)) return null;
  if (left <= 0)
    return (
      <p className="sc-countdown" data-ended="">
        {m.sale.ended}
      </p>
    );

  const value = parts(left);
  const units: [keyof typeof value, string][] = [
    ['d', m.sale.units.d],
    ['h', m.sale.units.h],
    ['m', m.sale.units.m],
    ['s', m.sale.units.s],
  ];
  const visible = units.filter(([key]) => (key === 'd' ? value.d > 0 : key === 's' ? !compact || value.d === 0 : true));

  return (
    <div className="sc-countdown" data-compact={compact || undefined} role="timer" aria-live="off">
      {compact ? null : <span className="sc-countdown__label">{m.sale.endsIn}</span>}
      <span className="sc-countdown__units">
        {visible.map(([key, label]) => (
          <span key={key} className="sc-countdown__unit" data-unit={key}>
            <b suppressHydrationWarning>{key === 'd' ? f.number(value[key]) : f.number(value[key]).padStart(2, f.number(0))}</b>
            <small>{label}</small>
          </span>
        ))}
      </span>
    </div>
  );
}
