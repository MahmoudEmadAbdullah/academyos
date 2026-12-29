import { defineMessages } from '../define';

export const plans = defineMessages({
  ar: {
    title: 'الباقات',
    heading: ['اختر ما ', 'يناسبك', ''] as [string, string, string],
    intro: 'كل باقة تفتح الكورسات المذكورة فيها فقط — ادفع مرّة واحدة ويُفتح الوصول على حسابك.',
    empty: 'لا توجد باقات متاحة حاليًّا.',
    emptyBrowse: 'لا توجد باقات متاحة حاليًّا. يمكنك تصفّح الكورسات ومعرفة طرق الالتحاق بكل منها.',
    browse: 'تصفّح الكورسات',
    opens: 'تفتح هذه الكورسات:',
    opensPlain: 'تفتح هذه الكورسات',
    unavailable: 'الدفع غير متاح حاليًّا — يُرجى التواصل مع المدرّس.',
  },
  en: {
    title: 'Plans',
    heading: ['Choose what ', 'suits you', ''] as [string, string, string],
    intro: 'Each plan unlocks only the courses listed in it — pay once and access is added to your account.',
    empty: 'There are no plans available right now.',
    emptyBrowse: 'There are no plans available right now. You can browse the courses and see how to join each one.',
    browse: 'Browse courses',
    opens: 'Unlocks these courses:',
    opensPlain: 'Unlocks these courses',
    unavailable: 'Payment is not available right now — please contact the instructor.',
  },
});
