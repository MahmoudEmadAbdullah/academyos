'use client';

import { useState } from 'react';
import { useI18n } from '@/lib/i18n/client';

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
  }

  const field = document.createElement('textarea');
  field.value = value;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.insetBlockStart = '0';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

export function CopyValue({ value, ltr = true }: { value: string; ltr?: boolean }) {
  const [copied, setCopied] = useState(false);
  const { m } = useI18n();

  return (
    <button
      type="button"
      className="sc-copy"
      data-copied={copied || undefined}
      onClick={async () => {
        if (!(await copyText(value))) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      <span dir={ltr ? 'ltr' : undefined}>{value}</span>
      <span className="sc-copy__hint">{copied ? m.common.copied : m.common.copy}</span>
    </button>
  );
}
