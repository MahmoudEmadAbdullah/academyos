import { defineMessages } from '../define';

export const legal = defineMessages({
  ar: {
    contents: 'محتويات الصفحة',
    updated: (date: string) => `آخر تحديث: ${date}`,
    links: 'الصفحات القانونية',
    backToTop: 'العودة إلى الأعلى',
  },
  en: {
    contents: 'On this page',
    updated: (date: string) => `Last updated: ${date}`,
    links: 'Legal pages',
    backToTop: 'Back to top',
  },
});
