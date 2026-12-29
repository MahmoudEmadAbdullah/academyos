import { defineMessages } from '../define';
import { formatFor } from '../format';

const ar = formatFor('ar').number;
const en = formatFor('en').number;

export const notifications = defineMessages({
  ar: {
    title: 'الإشعارات',
    bell: (count: number) => (count ? `الإشعارات (${ar(count)} غير مقروءة)` : 'الإشعارات'),
    markAll: 'تعليم الكل كمقروء',
    empty: 'لا توجد إشعارات',
    emptyHint: 'ستظهر هنا نتائج امتحاناتك وطلباتك ومواعيد حصصك.',
    failed: 'تعذّر تحميل الإشعارات. يُرجى المحاولة لاحقًا.',
    loadMore: 'عرض المزيد',
  },
  en: {
    title: 'Notifications',
    bell: (count: number) => (count ? `Notifications (${en(count)} unread)` : 'Notifications'),
    markAll: 'Mark all as read',
    empty: 'No notifications',
    emptyHint: 'Your exam results, orders and class times will appear here.',
    failed: 'Notifications could not be loaded. Please try again later.',
    loadMore: 'Show more',
  },
});
