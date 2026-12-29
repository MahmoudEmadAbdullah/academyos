import { defineMessages } from '../define';
import { formatFor } from '../format';
import type { CourseReviewStatus, EnumKey } from '@academyos/enums';

const ar = formatFor('ar').number;
const en = formatFor('en').number;
const arRating = (value: number) => ar(Math.round(value * 10) / 10);
const enRating = (value: number) => en(Math.round(value * 10) / 10);

export const reviews = defineMessages({
  ar: {
    title: 'آراء الطلاب',
    eyebrow: 'تقييمات حقيقية',
    outOf: (value: number) => `${arRating(value)} من ٥`,
    count: (n: number) =>
      n === 0
        ? 'لا توجد تقييمات بعد'
        : n === 1
          ? 'تقييم واحد'
          : n === 2
            ? 'تقييمان'
            : n % 100 >= 3 && n % 100 <= 10
              ? `${ar(n)} تقييمات`
              : `${ar(n)} تقييمًا`,
    starsRow: (stars: number) => (stars === 1 ? 'نجمة' : stars === 2 ? 'نجمتان' : `${ar(stars)} نجوم`),
    completedBadge: 'أتمّ الكورس',
    anonymous: 'طالب في المنصّة',
    empty: 'لا توجد آراء منشورة بعد.',
    emptyFirst: 'لا توجد آراء منشورة بعد — كن أول من يشارك تجربته.',
    more: 'آراء أخرى',
    writeTitle: 'شاركنا رأيك في الكورس',
    yourReview: 'تقييمك',
    ratingLabel: 'تقييمك من خمس نجوم',
    commentLabel: 'تعليقك (اختياري)',
    commentPlaceholder: 'ما الذي أعجبك؟ وما الذي يمكن تحسينه؟',
    moderationNote: 'يظهر تعليقك في الصفحة بعد مراجعة المدرّس، ويُحتسب تقييمك في النجوم فورًا.',
    editNote: 'تعديل التقييم يعيده إلى مراجعة المدرّس قبل ظهوره من جديد.',
    submit: 'إرسال التقييم',
    update: 'حفظ التعديل',
    remove: 'حذف تقييمي',
    sent: 'شكرًا لك، تم إرسال تقييمك وسيظهر بعد مراجعة المدرّس.',
    deleted: 'تم حذف تقييمك.',
    pickRating: 'يُرجى اختيار عدد النجوم',
    blockedNotStarted: 'يمكنك تقييم الكورس بعد إتمام درس واحد على الأقل.',
    blockedNoAccess: 'التقييم متاح للطلاب المشتركين في الكورس.',
    status: {
      PENDING: 'قيد المراجعة',
      APPROVED: 'يظهر في الصفحة',
      HIDDEN: 'لم يُعرض',
    } as Record<EnumKey<typeof CourseReviewStatus>, string>,
  },
  en: {
    title: 'Student reviews',
    eyebrow: 'Real reviews',
    outOf: (value: number) => `${enRating(value)} out of 5`,
    count: (n: number) => (n === 0 ? 'No reviews yet' : `${en(n)} ${n === 1 ? 'review' : 'reviews'}`),
    starsRow: (stars: number) => `${en(stars)} ${stars === 1 ? 'star' : 'stars'}`,
    completedBadge: 'Completed the course',
    anonymous: 'A student',
    empty: 'No published reviews yet.',
    emptyFirst: 'No published reviews yet — be the first to share your experience.',
    more: 'More reviews',
    writeTitle: 'Share your review of the course',
    yourReview: 'Your review',
    ratingLabel: 'Your rating out of five stars',
    commentLabel: 'Your comment (optional)',
    commentPlaceholder: 'What did you like? What could be better?',
    moderationNote: 'Your comment appears on the page after the instructor reviews it; your rating counts in the stars right away.',
    editNote: 'Editing your review sends it back to the instructor before it appears again.',
    submit: 'Submit review',
    update: 'Save changes',
    remove: 'Delete my review',
    sent: 'Thank you — your review was sent and will appear after the instructor reviews it.',
    deleted: 'Your review was deleted.',
    pickRating: 'Please choose a number of stars',
    blockedNotStarted: 'You can review the course after completing at least one lesson.',
    blockedNoAccess: 'Reviews are open to students enrolled in the course.',
    status: {
      PENDING: 'Under review',
      APPROVED: 'Shown on the page',
      HIDDEN: 'Not shown',
    } as Record<EnumKey<typeof CourseReviewStatus>, string>,
  },
});
