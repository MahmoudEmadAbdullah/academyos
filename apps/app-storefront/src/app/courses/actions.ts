'use server';

import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { REDEEM_JOIN_CODE } from '@/lib/queries';
import { isInternalPath, loginHref } from '@/lib/routes';
import { readStudent, studentRequest } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';

export async function redeemCodeAction(formData: FormData): Promise<void> {
  const code = String(formData.get('code') ?? '').trim();
  const raw = String(formData.get('back') ?? '/account');
  const back = isInternalPath(raw) ? raw : '/account';

  if (!(await readStudent())) redirect(loginHref(back));
  const { m, locale } = await getI18n();
  if (!code) redirect(withParam(back, 'e', m.auth.joinCodeRequired));

  let group = '';
  try {
    const data = await studentRequest<{ redeemJoinCode: { group: string } }>(REDEEM_JOIN_CODE, {
      host: await resolveHost(),
      code,
    });
    group = data.redeemJoinCode.group;
  } catch (error) {
    redirect(withParam(back, 'e', errorText(m, locale, error instanceof ApiError ? error : null)));
  }

  redirect(withParam(back, 'joined', group));
}

const withParam = (path: string, key: string, value: string): string =>
  `${path}${path.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(value)}`;
