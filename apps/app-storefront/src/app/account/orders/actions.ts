'use server';

import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';
import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { CREATE_PAYMENT_PROOF_UPLOAD, SUBMIT_PAYMENT_PROOF } from '@/lib/queries';
import { loginHref, orderHref } from '@/lib/routes';
import { readStudent, studentRequest } from '@/lib/student-session';
import { PAYMENT_PROOF_MAX_BYTES } from '@academyos/constants';

const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function submitProofAction(formData: FormData): Promise<void> {
  const code = String(formData.get('code') ?? '');
  const back = orderHref(code);
  if (!(await readStudent())) redirect(loginHref(back));
  const { m, locale } = await getI18n();

  const latin = (value: FormDataEntryValue | null) =>
    String(value ?? '').replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).trim();

  const receipt = formData.get('receipt');
  if (!(receipt instanceof File) || receipt.size === 0) {
    redirect(`${back}?e=${encodeURIComponent(m.orders.receiptRequired)}`);
  }
  if (!RECEIPT_TYPES.includes(receipt.type)) {
    redirect(`${back}?e=${encodeURIComponent(m.orders.receiptType)}`);
  }
  if (receipt.size > PAYMENT_PROOF_MAX_BYTES) {
    redirect(`${back}?e=${encodeURIComponent(m.orders.receiptSize)}`);
  }

  try {
    const host = await resolveHost();

    const { createPaymentProofUpload: slot } = await studentRequest<{
      createPaymentProofUpload: { uploadUrl: string; receiptKey: string };
    }>(CREATE_PAYMENT_PROOF_UPLOAD, {
      input: { host, code, mimetype: receipt.type, sizeInBytes: receipt.size },
    });

    const uploaded = await fetch(slot.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': receipt.type },
      body: Buffer.from(await receipt.arrayBuffer()),
      cache: 'no-store',
    });
    if (!uploaded.ok) throw new ApiError(m.orders.receiptUpload, 'RECEIPT_UPLOAD_FAILED', 502);

    await studentRequest(SUBMIT_PAYMENT_PROOF, {
      input: {
        host,
        code,
        receiptKey: slot.receiptKey,
        senderNumber: latin(formData.get('sender')),
        note: String(formData.get('note') ?? '').trim() || null,
      },
    });
  } catch (error) {
    const message =
      error instanceof ApiError && error.code === 'RECEIPT_UPLOAD_FAILED'
        ? error.message
        : errorText(m, locale, error instanceof ApiError ? error : null);
    redirect(`${back}?e=${encodeURIComponent(message)}`);
  }

  redirect(`${back}?sent=1`);
}
