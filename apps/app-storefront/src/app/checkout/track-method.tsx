'use client';

import { useEffect, useRef } from 'react';
import { track } from '@/lib/tracking';

export function TrackMethod() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const form = anchor.current?.closest('form');
    if (!form) return;

    const onChange = (event: Event) => {
      const input = event.target as HTMLInputElement | null;
      if (input?.name !== 'method' || !input.value) return;
      track('payment_method_selected', { entity: { kind: 'payment_method', id: input.value } });
    };

    form.addEventListener('change', onChange);
    return () => form.removeEventListener('change', onChange);
  }, []);

  return <span ref={anchor} hidden />;
}
