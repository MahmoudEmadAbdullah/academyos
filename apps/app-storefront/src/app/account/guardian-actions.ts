'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { resolveHost } from '@/lib/host';
import { SAVE_MY_GUARDIAN } from '@/lib/queries';
import { loginHref } from '@/lib/routes';
import { hasStudentCookie, studentRequest } from '@/lib/student-session';

export async function saveGuardianAction(formData: FormData): Promise<void> {
  if (!(await hasStudentCookie())) redirect(loginHref('/account'));
  const field = (name: string) => String(formData.get(name) ?? '').trim();
  let error: string | null = null;
  try {
    await studentRequest(SAVE_MY_GUARDIAN, {
      host: await resolveHost(),
      input: { name: field('name') || null, phone: field('phone') || null, email: field('email') || null, consent: formData.get('consent') === 'on' },
    });
  } catch (failure) {
    error = failure instanceof Error ? failure.message : String(failure);
  }
  revalidatePath('/account');
  redirect(error ? `/account?ge=${encodeURIComponent(error.slice(0, 200))}#guardian` : '/account?gs=1#guardian');
}
