'use client';

import { useI18n } from '@/lib/i18n/client';
import { useLayoutEffect, useSyncExternalStore } from 'react';
import { COLOR_MODE_KEY } from '@/lib/color-mode';

const stored = (): string | null => {
  try {
    return localStorage.getItem(COLOR_MODE_KEY);
  } catch {
    return null;
  }
};

const noop = () => () => {};

export function FirstLoadScript({ code }: { code: string }) {
  const fromServer = useSyncExternalStore(noop, () => false, () => true);
  return fromServer ? <script dangerouslySetInnerHTML={{ __html: code }} /> : null;
}

export function ColorModeKeeper() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      if (stored() === 'dark' && root.dataset.mode !== 'dark') root.dataset.mode = 'dark';
    };

    apply();
    const observer = new MutationObserver(apply);
    observer.observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    return () => observer.disconnect();
  }, []);

  return null;
}

export function ColorModeToggle({ className }: { className?: string }) {
  const { m } = useI18n();
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.mode === 'dark' ? 'light' : 'dark';
    if (next === 'dark') root.dataset.mode = 'dark';
    else delete root.dataset.mode;

    try {
      localStorage.setItem(COLOR_MODE_KEY, next);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={className ? `sc-mode ${className}` : 'sc-mode'}
      aria-label={m.system.colorMode}
      title={m.system.colorModeTitle}
    >
      <svg className="sc-mode__moon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z" />
      </svg>
      <svg className="sc-mode__sun" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
        <path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" />
      </svg>
    </button>
  );
}
