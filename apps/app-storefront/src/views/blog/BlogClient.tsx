'use client';

import { useEffect, useState } from 'react';
import { BLOG_SOURCE_COOKIE, BLOG_SOURCE_MAX_AGE_SEC } from '@/lib/blog-types';

export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    if (!document.cookie.split('; ').some((row) => row.startsWith(`${BLOG_SOURCE_COOKIE}=`))) {
      document.cookie = `${BLOG_SOURCE_COOKIE}=${encodeURIComponent(slug)}; path=/; max-age=${BLOG_SOURCE_MAX_AGE_SEC}; samesite=lax`;
    }
    const body = JSON.stringify({ slug });
    if (navigator.sendBeacon?.('/api/blog-view', new Blob([body], { type: 'application/json' }))) return;
    void fetch('/api/blog-view', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => undefined);
  }, [slug]);
  return null;
}

const ICONS: Record<string, string> = {
  whatsapp: 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 .9c.3.1.4.2.5.3.1.2.1.7-.2 1.4Z',
  facebook: 'M14 8h3V4h-3c-2.8 0-4 1.7-4 4.3V10H7v4h3v8h4v-8h3l.5-4H14V8.6c0-.4.2-.6.6-.6Z',
  x: 'M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2l7.3-8.4L1.6 3h6.4l4.4 5.9L17.7 3Zm-1.1 16.2h1.7L7.5 4.7H5.7l10.9 14.5Z',
  telegram: 'M21.5 4.1 18.4 19c-.2 1-.9 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.7-7.9c.4-.3-.1-.5-.6-.2L6.4 13l-4.6-1.4c-1-.3-1-1 .2-1.5L20.2 3c.8-.3 1.6.2 1.3 1.1Z',
  linkedin: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4v11H3v-11Zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6v5.4h-4v-4.8c0-1.2 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5v4.9h-4v-11Z',
};

const NAMES: Record<string, string> = { whatsapp: 'WhatsApp', facebook: 'Facebook', x: 'X', telegram: 'Telegram', linkedin: 'LinkedIn' };

export function ArticleShare({
  url,
  links,
  labels,
}: {
  url: string;
  links: { key: string; href: string }[];
  labels: { share: string; copy: string; copied: string };
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  };

  return (
    <div className="sc-blog-share" role="group" aria-label={labels.share}>
      <span className="sc-blog-share__label">{labels.share}</span>
      {links.map((link) => (
        <a key={link.key} href={link.href} target="_blank" rel="noopener noreferrer" className="sc-blog-share__item" aria-label={NAMES[link.key]} title={NAMES[link.key]}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d={ICONS[link.key]} fill="currentColor" />
          </svg>
        </a>
      ))}
      <button type="button" className="sc-blog-share__item sc-blog-share__copy" onClick={copy} aria-live="polite">
        {copied ? labels.copied : labels.copy}
      </button>
    </div>
  );
}
