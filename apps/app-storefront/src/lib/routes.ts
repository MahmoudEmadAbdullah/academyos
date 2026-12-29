import {
  INSTRUCTORS_PAGE_PATH as INSTRUCTORS_SLUG,
  ORDER_PAGE_PATH as ORDERS_SLUG,
  PLATFORM_LEGAL_PATHS as LEGAL_SLUGS,
} from '@academyos/constants';

export { INSTRUCTORS_SLUG, LEGAL_SLUGS, ORDERS_SLUG };

export { ACCOUNT_PAGE_SLUG, PRACTICE_PAGE_PATH as PRACTICE_SLUG } from '@academyos/constants';

export const ACCOUNT_LOGIN_SLUG = '/account/login';

export const ACCOUNT_VERIFY_SLUG = '/account/verify';

export const ACCOUNT_PHONE_SLUG = '/account/phone';

export const RETURN_TO_COOKIE = 'academyos_next';

export const isInternalPath = (path: string): boolean =>
  path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');

export const loginHref = (next: string): string =>
  `${ACCOUNT_LOGIN_SLUG}?next=${encodeURIComponent(next)}`;

export const phoneHref = (next: string): string =>
  `${ACCOUNT_PHONE_SLUG}?next=${encodeURIComponent(next)}`;

export const COURSES_SLUG = '/courses';
export const courseHref = (slug: string): string => `${COURSES_SLUG}/${slug}`;

export const CATEGORY_PARAM = 'category';
export const categoryHref = (slug: string): string => `${COURSES_SLUG}?${CATEGORY_PARAM}=${encodeURIComponent(slug)}`;
export const lessonHref = (slug: string, lesson: string): string => `${COURSES_SLUG}/${slug}/${lesson}`;

export const instructorHref = (slug: string): string => `${INSTRUCTORS_SLUG}/${slug}`;
export const lessonFileHref = (slug: string, lesson: string, file?: string): string =>
  `/api/lesson-file?course=${encodeURIComponent(slug)}&lesson=${encodeURIComponent(lesson)}${file ? `&file=${encodeURIComponent(file)}` : ''}`;

export const orderHref = (code: string): string => `${ORDERS_SLUG}/${encodeURIComponent(code)}`;

export const EXAMS_SLUG = '/account/exams';
export const examHref = (exam: string): string => `${EXAMS_SLUG}/${encodeURIComponent(exam)}`;

export const PLANS_SLUG = '/plans';

export const CHECKOUT_SLUG = '/checkout';
export const checkoutHref = (course: string, offer: string, coupon?: string | null): string =>
  `${CHECKOUT_SLUG}?course=${encodeURIComponent(course)}&offer=${encodeURIComponent(offer)}${
    coupon ? `&coupon=${encodeURIComponent(coupon)}` : ''
  }`;

export const PREVIEW_COOKIE = 'academyos_preview';
export const PREVIEW_EXIT = 'exit';

export type LegalKey = keyof typeof LEGAL_SLUGS;
