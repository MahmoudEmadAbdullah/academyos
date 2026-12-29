'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { resolveHost } from '@/lib/host';
import { SET_PROFILE_SHARE } from '@/lib/queries';
import { loginHref } from '@/lib/routes';
import { hasStudentCookie, studentRequest } from '@/lib/student-session';

const ACTIONS = {
  enable: 'ENABLE',
  rotate: 'ROTATE',
  disable: 'DISABLE',
} as const;

export async function profileShareAction(formData: FormData): Promise<void> {
  if (!(await hasStudentCookie())) redirect(loginHref('/account'));
  const action = ACTIONS[String(formData.get('action')) as keyof typeof ACTIONS];
  if (action) {
    try {
      await studentRequest(SET_PROFILE_SHARE, {
        host: await resolveHost(),
        action,
      });
    } catch {
    }
  }
  revalidatePath('/account');
  redirect('/account#profile-share');
}
