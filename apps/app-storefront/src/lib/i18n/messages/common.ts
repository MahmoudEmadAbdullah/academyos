import { defineMessages } from '../define';
import { formatFor } from '../format';

const ar = formatFor('ar').number;
const en = formatFor('en').number;

const AR_PERIODS: Record<number, string> = { 30: 'شهر', 60: 'شهران', 90: '٣ أشهر', 180: '٦ أشهر', 365: 'سنة' };
const EN_PERIODS: Record<number, string> = { 30: '1 month', 60: '2 months', 90: '3 months', 180: '6 months', 365: '1 year' };

export const common = defineMessages({
  ar: {
    language: { ar: 'العربية', en: 'English', switchTo: 'English', label: 'اللغة' },
    poweredBy: { lead: 'صُنع بواسطة', brand: 'أكاديمي أو إس' },
    loading: 'جارٍ التحميل…',
    back: 'رجوع',
    close: 'إغلاق',
    cancel: 'إلغاء',
    save: 'حفظ',
    retry: 'إعادة المحاولة',
    copy: 'نسخ',
    copied: 'تم النسخ',
    or: 'أو',
    home: 'الرئيسية',
    courses: 'الكورسات',
    plans: 'الباقات',
    account: 'حسابي',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    myExams: 'امتحاناتي',
    myOrders: 'طلباتي',
    free: 'مجاني',
    paid: 'مدفوع',
    lifetime: 'مدى الحياة',
    lessons: (n: number) =>
      n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} دروس` : `${ar(n)} درسًا`,
    courseCount: (n: number) => `${ar(n)} كورس`,
    minutes: (n: number) => `${ar(n)} دقيقة`,
    hours: (n: number) => `${ar(n)} ساعة`,
    hoursMinutes: (h: number, m: number) => `${ar(h)} س ${ar(m)} د`,
    days: (n: number) => `${ar(n)} يوم`,
    period: (days: number | null) =>
      days === null ? 'مدى الحياة' : (AR_PERIODS[days] ?? `${ar(days)} يوم`),
    once: 'مرّة واحدة',
    accessFor: (days: number | null) => (days === null ? 'وصول مدى الحياة' : `وصول لمدّة ${AR_PERIODS[days] ?? `${ar(days)} يوم`}`),
    perMonth: (amount: string) => `أي ${amount} في الشهر`,
    breadcrumb: 'مسار الصفحة',
    ofTotal: (done: number, total: number) => `${ar(done)} من ${ar(total)}`,
    percent: (n: number) => `${ar(n)}٪`,
    errorGeneric: 'حدث خطأ غير متوقّع. يُرجى المحاولة مرّة أخرى.',
    sep: '، ',
    duration: (totalSec: number) => {
      if (!totalSec) return null;
      if (totalSec < 60) return 'أقل من دقيقة';
      const hours = Math.floor(totalSec / 3600);
      const minutes = Math.round((totalSec % 3600) / 60);
      if (!hours) return minutes === 1 ? 'دقيقة واحدة' : `${ar(minutes)} دقيقة`;
      return minutes ? `${ar(hours)} ساعة ${ar(minutes)} دقيقة` : `${ar(hours)} ساعة`;
    },
  },
  en: {
    language: { ar: 'العربية', en: 'English', switchTo: 'العربية', label: 'Language' },
    poweredBy: { lead: 'Powered by', brand: 'AcademyOS' },
    loading: 'Loading…',
    back: 'Back',
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    retry: 'Try again',
    copy: 'Copy',
    copied: 'Copied',
    or: 'or',
    home: 'Home',
    courses: 'Courses',
    plans: 'Plans',
    account: 'My account',
    signIn: 'Sign in',
    signOut: 'Sign out',
    myExams: 'My exams',
    myOrders: 'My orders',
    free: 'Free',
    paid: 'Paid',
    lifetime: 'Lifetime',
    lessons: (n: number) => `${en(n)} ${n === 1 ? 'lesson' : 'lessons'}`,
    courseCount: (n: number) => `${en(n)} ${n === 1 ? 'course' : 'courses'}`,
    minutes: (n: number) => `${en(n)} min`,
    hours: (n: number) => `${en(n)} ${n === 1 ? 'hour' : 'hours'}`,
    hoursMinutes: (h: number, m: number) => `${en(h)} h ${en(m)} min`,
    days: (n: number) => `${en(n)} ${n === 1 ? 'day' : 'days'}`,
    period: (days: number | null) =>
      days === null ? 'Lifetime' : (EN_PERIODS[days] ?? `${en(days)} ${days === 1 ? 'day' : 'days'}`),
    once: 'One-time',
    accessFor: (days: number | null) =>
      days === null ? 'Lifetime access' : `Access for ${EN_PERIODS[days] ?? `${en(days)} days`}`,
    perMonth: (amount: string) => `That is ${amount} per month`,
    breadcrumb: 'Breadcrumb',
    ofTotal: (done: number, total: number) => `${en(done)} of ${en(total)}`,
    percent: (n: number) => `${en(n)}%`,
    errorGeneric: 'Something went wrong. Please try again.',
    sep: ' · ',
    duration: (totalSec: number) => {
      if (!totalSec) return null;
      if (totalSec < 60) return 'Under a minute';
      const hours = Math.floor(totalSec / 3600);
      const minutes = Math.round((totalSec % 3600) / 60);
      if (!hours) return `${en(minutes)} min`;
      return minutes ? `${en(hours)} h ${en(minutes)} min` : `${en(hours)} ${hours === 1 ? 'hour' : 'hours'}`;
    },
  },
});
