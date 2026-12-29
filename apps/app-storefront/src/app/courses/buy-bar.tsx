'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';

export function BuyBar({ from, target }: { from: string; target: string }) {
  const [hidden, setHidden] = useState(false);
  const { m } = useI18n();

  useEffect(() => {
    const plans = document.getElementById(target);
    if (!plans) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(plans);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div className="sc-buybar" data-hidden={hidden || undefined}>
      <p className="sc-buybar__price">
        <span>{m.course.from}</span>
        <strong>{from}</strong>
      </p>
      <a href={`#${target}`} className="sc-button">
        {m.course.showPlans}
      </a>
    </div>
  );
}
