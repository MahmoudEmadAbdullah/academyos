'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { errorText } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n/current';
import { DELETE_COURSE_REVIEW, SAVE_COURSE_REVIEW } from '@/lib/queries';
import { courseHref, loginHref } from '@/lib/routes';
import { hasStudentCookie, studentRequest } from '@/lib/student-session';

export async function saveReviewAction(formData: FormData): Promise<void> {
  const slug = String(formData.get('course') ?? '');
  const back = courseHref(slug);
  if (!(await hasStudentCookie())) redirect(loginHref(back));

  const { m, locale } = await getI18n();
  const rating = Number(formData.get('rating'));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) redirect(`${back}?re=${encodeURIComponent(m.reviews.pickRating)}#reviews`);

  try {
    await studentRequest(SAVE_COURSE_REVIEW, {
      input: {
        host: await resolveHost(),
        course: slug,
        rating,
        comment: String(formData.get('comment') ?? ''),
      },
    });
  } catch (error) {
    redirect(`${back}?re=${encodeURIComponent(errorText(m, locale, error instanceof ApiError ? error : null))}#reviews`);
  }
  revalidatePath(back);
  redirect(`${back}?review=sent#reviews`);
}

export async function deleteReviewAction(formData: FormData): Promise<void> {
  const slug = String(formData.get('course') ?? '');
  const back = courseHref(slug);
  if (!(await hasStudentCookie())) redirect(loginHref(back));
  try {
    await studentRequest(DELETE_COURSE_REVIEW, {
      host: await resolveHost(),
      course: slug,
    });
  } catch {
  }
  revalidatePath(back);
  redirect(`${back}?review=deleted#reviews`);
}
