'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { ACCOUNT_LOGIN_SLUG, CHECKOUT_SLUG, COURSES_SLUG } from '@/lib/routes';
import { track } from '@/lib/tracking';

const NOTICE_KEY = 'ee_notice';

const readDismissed = (): boolean => {
  try {
    return localStorage.getItem(NOTICE_KEY) === '1';
  } catch {
    return true;
  }
};

const onStorage = (notify: () => void) => {
  window.addEventListener('storage', notify);
  return () => window.removeEventListener('storage', notify);
};

const COPY = {
  ar: {
    text: 'تستخدم هذه المنصّة ملفات تعريف الارتباط (cookies) لقياس الزيارات وتحسين تجربتك.',
    ok: 'موافق',
    label: 'إشعار ملفات تعريف الارتباط',
  },
  en: {
    text: 'This platform uses cookies to measure visits and improve your experience.',
    ok: 'Got it',
    label: 'Cookie notice',
  },
} as const;

export function Tracker({ locale }: { locale?: string }) {
  const pathname = usePathname();
  const [closed, setClosed] = useState(false);
  const dismissed = useSyncExternalStore(onStorage, readDismissed, () => true);

  const tracked = useRef<string | null>(null);

  useEffect(() => {
    if (tracked.current === pathname) return;
    tracked.current = pathname;

    track('page_viewed');

    const [, first, second, third] = pathname.split('/');
    if (`/${first}` === COURSES_SLUG && second && !third) {
      track('course_viewed', { entity: { kind: 'course', id: second } });
    } else if (`/${first}` === COURSES_SLUG && second && third) {
      track('lesson_viewed', { entity: { kind: 'lesson', id: third } });
    } else if (pathname === ACCOUNT_LOGIN_SLUG) {
      track('signup_started');
    } else if (pathname === CHECKOUT_SLUG) {
      const offer = new URLSearchParams(location.search).get('offer');
      track('checkout_started', offer ? { entity: { kind: 'offer', id: offer } } : {});
    }
  }, [pathname]);

  if (dismissed || closed) return null;

  const copy = locale?.startsWith('en') ? COPY.en : COPY.ar;
  const dismiss = () => {
    setClosed(true);
    try {
      localStorage.setItem(NOTICE_KEY, '1');
    } catch {
    }
  };

  return (
    <aside className="sc-notice" role="region" aria-label={copy.label}>
      <p>{copy.text}</p>
      <button type="button" className="sc-notice__ok" onClick={dismiss}>
        {copy.ok}
      </button>
    </aside>
  );
}
