'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { BLOG_SOURCE_COOKIE } from '@/lib/blog-types';
import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { CREATE_ORDER } from '@/lib/queries';
import { getMyOrders } from '@/lib/commerce';
import { checkoutHref, courseHref, loginHref, orderHref } from '@/lib/routes';
import { hasStudentCookie, studentRequest } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { errorText } from '@/lib/i18n';

const SESSION_ERRORS = new Set(['TOKEN_MISSING', 'TOKEN_EXPIRED', 'TOKEN_INVALID', 'SESSION_REVOKED', 'SESSION_EXPIRED']);

export async function createOrderAction(formData: FormData): Promise<void> {
  const course = String(formData.get('course') ?? '');
  const offer = String(formData.get('offer') ?? '');
  const method = String(formData.get('method') ?? '');
  const coupon = String(formData.get('coupon') ?? '').trim() || null;
  const back = checkoutHref(course, offer, coupon);

  if (!(await hasStudentCookie())) redirect(loginHref(back));
  const { m, locale } = await getI18n();
  if (!method) redirect(`${back}&e=${encodeURIComponent(m.errors.chooseMethod)}`);

  const raw = (await cookies()).get(BLOG_SOURCE_COOKIE)?.value;
  let blogSource: string | null = null;
  try {
    blogSource = raw ? decodeURIComponent(raw).slice(0, 200) : null;
  } catch {
    blogSource = null;
  }

  let target = '';
  try {
    const data = await studentRequest<{ createOrder: { redirectUrl: string | null; order: { code: string } } }>(
      CREATE_ORDER,
      { input: { host: await resolveHost(), offer, method, coupon, blogSource } },
    );
    target = data.createOrder.redirectUrl ?? orderHref(data.createOrder.order.code);
  } catch (error) {
    if (error instanceof ApiError && error.code && SESSION_ERRORS.has(error.code)) redirect(loginHref(back));
    const message = errorText(m, locale, error instanceof ApiError ? error : null);

    if (error instanceof ApiError && error.code === 'ORDER_UNDER_REVIEW') {
      const waiting = (await getMyOrders()).find((order) => order.status === 'AWAITING_REVIEW');
      if (waiting) redirect(`${orderHref(waiting.code)}?e=${encodeURIComponent(message)}`);
    }
    if (error instanceof ApiError && error.code === 'ALREADY_SUBSCRIBED' && course) redirect(courseHref(course));

    redirect(`${back}&e=${encodeURIComponent(message)}`);
  }

  redirect(target);
}
