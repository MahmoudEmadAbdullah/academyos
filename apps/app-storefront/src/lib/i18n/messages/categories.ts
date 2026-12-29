import { defineMessages } from '../define';
import { formatFor } from '../format';

const ar = formatFor('ar').number;
const en = formatFor('en').number;

export const categories = defineMessages({
  ar: {
    all: 'كل الكورسات',
    allIn: (name: string) => `الكل في ${name}`,
    count: (n: number) => ar(n),
    courses: (n: number) =>
      n === 0 ? 'لا كورسات بعد' : n === 1 ? 'كورس واحد' : n === 2 ? 'كورسان' : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} كورسات` : `${ar(n)} كورسًا`,
    filter: 'تصفية الكورسات',
    empty: 'لا توجد كورسات منشورة هنا بعد.',
    notFound: 'هذا القسم غير متاح حاليًّا.',
    browseAll: 'تصفّح كل الكورسات',
  },
  en: {
    all: 'All courses',
    allIn: (name: string) => `All in ${name}`,
    count: (n: number) => en(n),
    courses: (n: number) => (n === 0 ? 'No courses yet' : `${en(n)} ${n === 1 ? 'course' : 'courses'}`),
    filter: 'Filter courses',
    empty: 'No published courses here yet.',
    notFound: 'This section is not available right now.',
    browseAll: 'Browse all courses',
  },
});
