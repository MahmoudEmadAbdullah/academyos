'use client';

import { useSyncExternalStore } from 'react';
import { intlTag } from '@/lib/i18n/config';
import { useI18n } from '@/lib/i18n/client';

const subscribe = () => () => {};

export function LocalTime({ iso, dateOnly = false }: { iso: string; dateOnly?: boolean }) {
  const { locale } = useI18n();
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Date(iso).toLocaleString(intlTag(locale), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        ...(dateOnly ? {} : { hour: 'numeric', minute: '2-digit' }),
      }),
    () => '',
  );

  return <time dateTime={iso}>{text || '…'}</time>;
}
