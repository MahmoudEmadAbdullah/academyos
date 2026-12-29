'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';
import { PAYMENT_PROOF_MAX_BYTES as RECEIPT_MAX_BYTES } from '@academyos/constants';

export { RECEIPT_MAX_BYTES };

export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ReceiptInput() {
  const { m } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <div className="sc-receipt" data-filled={file ? '' : undefined}>
      <label className="sc-receipt__drop">
        <input
          type="file"
          name="receipt"
          required
          accept={RECEIPT_TYPES.join(',')}
          onChange={(event) => {
            const input = event.currentTarget;
            const picked = input.files?.[0] ?? null;
            const reject = (message: string) => {
              input.value = '';
              setFile(null);
              setProblem(message);
            };

            if (!picked) return reject('');
            if (!RECEIPT_TYPES.includes(picked.type)) return reject(m.orders.receiptType);
            if (picked.size > RECEIPT_MAX_BYTES) return reject(m.orders.receiptSize);

            setProblem(null);
            setFile(picked);
          }}
        />

        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="sc-receipt__thumb" src={preview} alt="" />
        ) : (
          <span className="sc-receipt__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V4m0 0-4 4m4-4 4 4" />
              <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
          </span>
        )}

        <span className="sc-receipt__text">
          <span className="sc-receipt__title" dir="auto">
            {file ? file.name : m.orders.receiptPick}
          </span>
          <span className="sc-receipt__hint">
            {file ? m.orders.receiptChange : m.orders.receiptHint}
          </span>
        </span>
      </label>

      {problem ? (
        <p className="sc-receipt__error" role="alert">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
