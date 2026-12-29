'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { ANSWER_PRACTICE, START_PRACTICE, type PracticeSession, type PracticeStreak } from '@/lib/practice';
import { PRACTICE_SLUG, loginHref } from '@/lib/routes';
import { readStudent, studentRequest } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';

const message = async (error: unknown): Promise<string> => {
  const { m, locale } = await getI18n();
  return error instanceof ApiError ? errorText(m, locale, error) : m.errors.network;
};

export async function startPracticeAction(): Promise<void> {
  if (!(await readStudent())) redirect(loginHref(PRACTICE_SLUG));

  let failed: string | null = null;
  try {
    await studentRequest(START_PRACTICE, { host: await resolveHost() });
  } catch (error) {
    failed = await message(error);
  }
  redirect(failed ? `${PRACTICE_SLUG}?e=${encodeURIComponent(failed)}` : PRACTICE_SLUG);
}

export interface AnswerInput {
  question: string;
  option?: string | null;
  boolean?: boolean | null;
}

export type AnswerResult =
  | { ok: true; session: PracticeSession; streak: PracticeStreak | null }
  | { ok: false; error: string };

export async function answerPracticeAction(input: AnswerInput): Promise<AnswerResult> {
  try {
    const data = await studentRequest<{ answerPractice: { session: PracticeSession; streak: PracticeStreak | null } }>(
      ANSWER_PRACTICE,
      { input: { host: await resolveHost(), ...input } },
    );
    if (data.answerPractice.session.completed) revalidatePath('/account');
    return { ok: true, ...data.answerPractice };
  } catch (error) {
    return { ok: false, error: await message(error) };
  }
}
