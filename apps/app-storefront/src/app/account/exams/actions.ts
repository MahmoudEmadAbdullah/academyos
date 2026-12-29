'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ApiError } from '@/lib/api';
import { REPORT_EXAM_BLUR, SAVE_EXAM_ANSWER, START_EXAM, SUBMIT_EXAM } from '@/lib/exams';
import { resolveHost } from '@/lib/host';
import { examHref, loginHref } from '@/lib/routes';
import { readStudent, studentRequest } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';

const message = async (error: unknown): Promise<string> => {
  const { m, locale } = await getI18n();
  return error instanceof ApiError ? errorText(m, locale, error) : m.errors.network;
};

export async function startExamAction(formData: FormData): Promise<void> {
  const exam = String(formData.get('exam') ?? '');
  const back = examHref(exam);
  if (!(await readStudent())) redirect(loginHref(back));

  let failed: string | null = null;
  try {
    await studentRequest(START_EXAM, { host: await resolveHost(), exam });
  } catch (error) {
    failed = await message(error);
  }

  redirect(failed ? `${back}?e=${encodeURIComponent(failed)}` : back);
}

export interface SaveAnswerInput {
  exam: string;
  question: string;
  option?: string | null;
  boolean?: boolean | null;
  text?: string | null;
}

export async function saveExamAnswerAction(input: SaveAnswerInput): Promise<{ ok: boolean; error?: string }> {
  try {
    await studentRequest(SAVE_EXAM_ANSWER, { host: await resolveHost(), input });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: await message(error) };
  }
}

export async function submitExamAction(exam: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await studentRequest(SUBMIT_EXAM, { host: await resolveHost(), exam });
    revalidatePath(examHref(exam));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: await message(error) };
  }
}

export async function reportExamBlurAction(exam: string): Promise<void> {
  try {
    await studentRequest(REPORT_EXAM_BLUR, { host: await resolveHost(), exam });
  } catch {
  }
}
