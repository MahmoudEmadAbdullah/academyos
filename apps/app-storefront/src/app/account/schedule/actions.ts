'use server';

import { revalidatePath } from 'next/cache';
import { ApiError } from '@/lib/api';
import type { CheckInResult, StudentAttendance } from '@/lib/attendance-types';
import { resolveHost } from '@/lib/host';
import { errorText } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n/current';
import { CHECK_IN_ATTENDANCE, CHECK_IN_ONLINE } from '@/lib/queries';
import { SCHEDULE_SLUG } from '@/lib/schedule-types';
import { studentRequest } from '@/lib/student-session';

const failure = async (error: unknown): Promise<CheckInResult> => {
  const { m, locale } = await getI18n();
  return { ok: false, error: error instanceof ApiError ? errorText(m, locale, error) : m.errors.network };
};

export async function checkInAction(code: string): Promise<CheckInResult> {
  try {
    const data = await studentRequest<{ checkInAttendance: { attendance: StudentAttendance } }>(CHECK_IN_ATTENDANCE, {
      host: await resolveHost(),
      code: String(code).slice(0, 80),
    });
    revalidatePath(SCHEDULE_SLUG);
    return { ok: true, attendance: data.checkInAttendance.attendance };
  } catch (error) {
    return failure(error);
  }
}

export async function checkInOnlineAction(session: string): Promise<CheckInResult> {
  try {
    const data = await studentRequest<{ checkInOnlineSession: { attendance: StudentAttendance } }>(CHECK_IN_ONLINE, {
      host: await resolveHost(),
      session: String(session).slice(0, 40),
    });
    revalidatePath(SCHEDULE_SLUG);
    return { ok: true, attendance: data.checkInOnlineSession.attendance };
  } catch (error) {
    return failure(error);
  }
}
