'use server';

import { redirect } from 'next/navigation';
import { ApiError, gql } from '@/lib/api';
import { COMPLETE_GUARDIAN_AUTH, REQUEST_GUARDIAN_LINK, SET_GUARDIAN_REPORT_EMAIL, START_GUARDIAN_AUTH } from '@/lib/guardian';
import { clearGuardianSession, guardianRequest, saveGuardianSession } from '@/lib/guardian-session';
import { GUARDIAN_SLUG, type GuardianActionResult } from '@/lib/guardian-types';
import { resolveHost } from '@/lib/host';
import { errorText } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n/current';

const failure = async (error: unknown): Promise<GuardianActionResult> => {
  const { m, locale } = await getI18n();
  return { ok: false, error: error instanceof ApiError ? errorText(m, locale, error) : m.errors.network };
};

export async function startGuardianLogin(email: string): Promise<GuardianActionResult> {
  try {
    const data = await gql<{ startGuardianAuth: { otpId: string } }>(START_GUARDIAN_AUTH, {
      variables: { input: { host: await resolveHost(), email: String(email).trim().slice(0, 254) } },
      revalidate: 0,
    });
    return { ok: true, otpId: data.startGuardianAuth.otpId };
  } catch (error) {
    return failure(error);
  }
}

export async function completeGuardianLogin(otpId: string, code: string): Promise<GuardianActionResult> {
  try {
    const data = await gql<{ completeGuardianAuth: { tokens: { accessToken: string; refreshToken: string | null } } }>(COMPLETE_GUARDIAN_AUTH, {
      variables: { input: { host: await resolveHost(), otpId, code: String(code).trim().slice(0, 8), context: { deviceId: 'web' } } },
      revalidate: 0,
    });
    await saveGuardianSession(data.completeGuardianAuth.tokens);
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function requestGuardianLink(input: { studentCode: string; name: string; phone: string }): Promise<GuardianActionResult> {
  try {
    const data = await guardianRequest<{ requestGuardianLink: { message: string } }>(REQUEST_GUARDIAN_LINK, {
      input: {
        host: await resolveHost(),
        studentCode: String(input.studentCode).replace(/\D/g, '').slice(0, 12),
        name: String(input.name ?? '').trim().slice(0, 80) || null,
        phone: String(input.phone ?? '').trim().slice(0, 20) || null,
      },
    });
    return { ok: true, message: data.requestGuardianLink.message };
  } catch (error) {
    return failure(error);
  }
}

export async function setGuardianReportEmail(muted: boolean): Promise<GuardianActionResult> {
  try {
    const data = await guardianRequest<{ setGuardianReportEmail: { message: string } }>(SET_GUARDIAN_REPORT_EMAIL, {
      host: await resolveHost(),
      muted: Boolean(muted),
    });
    return { ok: true, message: data.setGuardianReportEmail.message };
  } catch (error) {
    return failure(error);
  }
}

export async function guardianLogout(): Promise<void> {
  await clearGuardianSession();
  redirect(GUARDIAN_SLUG);
}
