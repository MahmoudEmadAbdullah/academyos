import { defineMessages } from '../define';
import { formatFor } from '../format';

const ar = formatFor('ar').number;
const en = formatFor('en').number;

export const instructors = defineMessages({
  ar: {
    heading: (n: number) => (n > 1 ? 'مدرّسو الكورس' : 'مدرّس الكورس'),
    lead: 'الرئيسي',
    courses: (n: number) =>
      n === 0 ? 'لا كورسات منشورة بعد' : n === 1 ? 'كورس واحد' : n === 2 ? 'كورسان' : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} كورسات` : `${ar(n)} كورسًا`,
    onPlatform: 'على المنصّة',
    viewProfile: 'عرض الملف وكل الكورسات',
    about: 'نبذة',
    rating: (avg: string, n: number) => `${avg} من ${ar(n)} تقييم`,
    allCourses: (name: string) => `كورسات ${name}`,
    noCourses: 'لا توجد كورسات منشورة لهذا المدرّس بعد.',
    schedule: 'مواعيد المجموعات',
    scheduleLead: (name: string) => `مواعيد ${name} الأسبوعية في القاعات والحصص الأونلاين — اختر المجموعة المناسبة لك.`,
    courseSchedule: 'مواعيد الكورس',
    courseScheduleLead: 'المواعيد الأسبوعية لمجموعات هذا الكورس في القاعات والحصص الأونلاين — اختر المجموعة المناسبة لك.',
    online: 'أونلاين',
    gridDay: 'اليوم',
    gridTime: 'الوقت',
    gridCount: (count: number, shown: string) =>
      count === 1 ? 'حصّة واحدة' : count === 2 ? 'حصّتان' : count <= 10 ? `${shown} حصص` : `${shown} حصّة`,
    back: 'كل الكورسات',
    cardCaption: 'المدرّس',
    listTitle: 'المدرّسون',
    listIntro: 'تعرّف على مدرّسي المنصّة، واختر من تريد أن تتعلّم معه.',
    listEmpty: 'لا يوجد مدرّسون معروضون حاليًّا.',
    stars: (avg: string) => `${avg} من ٥`,
  },
  en: {
    heading: (n: number) => (n > 1 ? 'Course instructors' : 'Course instructor'),
    lead: 'Lead',
    courses: (n: number) => (n === 0 ? 'No published courses yet' : `${en(n)} ${n === 1 ? 'course' : 'courses'}`),
    onPlatform: 'on this platform',
    viewProfile: 'View profile and all courses',
    about: 'About',
    rating: (avg: string, n: number) => `${avg} from ${en(n)} ${n === 1 ? 'review' : 'reviews'}`,
    allCourses: (name: string) => `Courses by ${name}`,
    noCourses: 'This instructor has no published courses yet.',
    schedule: 'Group times',
    scheduleLead: (name: string) => `${name}'s weekly times in class and online — choose the group that suits you.`,
    courseSchedule: 'Course times',
    courseScheduleLead: 'Weekly times for this course’s groups in class and online — choose the group that suits you.',
    online: 'Online',
    gridDay: 'Day',
    gridTime: 'Time',
    gridCount: (count: number, shown: string) => (count === 1 ? '1 class' : `${shown} classes`),
    back: 'All courses',
    cardCaption: 'Instructor',
    listTitle: 'Instructors',
    listIntro: 'Meet the instructors on this platform and choose who you want to learn with.',
    listEmpty: 'There are no instructors to show right now.',
    stars: (avg: string) => `${avg} out of 5`,
  },
});
