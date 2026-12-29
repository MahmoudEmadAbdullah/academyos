'use server';

import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError, gql } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { COMPLETE_STUDENT_AUTH, START_STUDENT_AUTH, UPDATE_STUDENT_PHONE } from '@/lib/queries';
import {
  ACCOUNT_LOGIN_SLUG,
  ACCOUNT_PHONE_SLUG,
  ACCOUNT_VERIFY_SLUG,
  RETURN_TO_COOKIE,
  isInternalPath,
} from '@/lib/routes';
import {
  clearSession,
  isSecureRequest,
  saveSession,
  studentRequest,
} from '@/lib/student-session';

const PENDING_COOKIE = 'academyos_otp';
const PENDING_TTL_SEC = 60 * 10;

interface Pending {
  otpId: string;
  email: string;
}

export async function readPending(): Promise<Pending | null> {
  const raw = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Pending;
    return parsed.otpId && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

async function writePending(pending: Pending): Promise<void> {
  const jar = await cookies();
  jar.set(PENDING_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: 'lax',
    secure: await isSecureRequest(),
    path: '/',
    maxAge: PENDING_TTL_SEC,
  });
}

export async function clearPending(): Promise<void> {
  (await cookies()).delete(PENDING_COOKIE);
}

const withError = (path: string, message: string): never =>
  redirect(`${path}?e=${encodeURIComponent(message)}`);

const messageOf = async (error: unknown): Promise<string> => {
  const { m, locale } = await getI18n();
  return errorText(m, locale, error instanceof ApiError ? error : null);
};

const authText = async () => (await getI18n()).m.auth;

export async function startAuthAction(formData: FormData): Promise<void> {
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();

  if (!email) withError(ACCOUNT_LOGIN_SLUG, (await authText()).emailRequired);

  const host = await resolveHost();

  try {
    const data = await gql<{
      startStudentAuth: { otpId: string };
    }>(START_STUDENT_AUTH, { variables: { input: { host, email } }, revalidate: 0 });

    await writePending({ otpId: data.startStudentAuth.otpId, email });
  } catch (error) {
    withError(ACCOUNT_LOGIN_SLUG, await messageOf(error));
  }

  redirect(ACCOUNT_VERIFY_SLUG);
}

export async function completeAuthAction(formData: FormData): Promise<void> {
  const pending = await readPending();
  if (!pending) withError(ACCOUNT_LOGIN_SLUG, (await authText()).expired);

  const code = String(formData.get('code') ?? '').trim();
  const fullname = String(formData.get('fullname') ?? '').trim();

  if (!code) withError(ACCOUNT_VERIFY_SLUG, (await authText()).codeRequired);

  const host = await resolveHost();
  let needsPhone = false;

  try {
    const data = await gql<{
      completeStudentAuth: {
        student: { phone: string | null };
        tokens: { accessToken: string; refreshToken: string | null; expiresIn: number };
      };
    }>(COMPLETE_STUDENT_AUTH, {
      variables: {
        input: {
          host,
          otpId: pending!.otpId,
          code,
          fullname: fullname || undefined,
          context: { deviceId: 'storefront-web', useCookies: false },
        },
      },
      revalidate: 0,
    });

    await saveSession(data.completeStudentAuth.tokens);
    await clearPending();
    needsPhone = !data.completeStudentAuth.student.phone;
  } catch (error) {
    withError(ACCOUNT_VERIFY_SLUG, await messageOf(error));
  }

  redirect(needsPhone ? ACCOUNT_PHONE_SLUG : await takeReturnTo());
}

export async function savePhoneAction(formData: FormData): Promise<void> {
  const phone = String(formData.get('phone') ?? '').trim();
  if (!phone) withError(ACCOUNT_PHONE_SLUG, (await authText()).phoneRequired);

  try {
    await studentRequest(UPDATE_STUDENT_PHONE, {
      input: { host: await resolveHost(), phone },
    });
  } catch (error) {
    withError(ACCOUNT_PHONE_SLUG, await messageOf(error));
  }

  redirect(await takeReturnTo());
}

async function takeReturnTo(): Promise<string> {
  const jar = await cookies();
  const next = jar.get(RETURN_TO_COOKIE)?.value;
  jar.delete(RETURN_TO_COOKIE);

  return next && isInternalPath(next) ? next : '/account';
}

export async function restartAuthAction(): Promise<void> {
  await clearPending();
  redirect(ACCOUNT_LOGIN_SLUG);
}

export async function resendCodeAction(): Promise<void> {
  const pending = await readPending();
  if (!pending) withError(ACCOUNT_LOGIN_SLUG, (await authText()).expired);

  const host = await resolveHost();

  try {
    const data = await gql<{ startStudentAuth: { otpId: string } }>(START_STUDENT_AUTH, {
      variables: { input: { host, email: pending!.email } },
      revalidate: 0,
    });

    await writePending({ otpId: data.startStudentAuth.otpId, email: pending!.email });
  } catch (error) {
    withError(ACCOUNT_VERIFY_SLUG, await messageOf(error));
  }

  redirect(`${ACCOUNT_VERIFY_SLUG}?sent=1`);
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  await clearPending();
  redirect(ACCOUNT_LOGIN_SLUG);
}
