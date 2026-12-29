import { defineMessages } from '../define';

export const sale = defineMessages({
  ar: {
    badge: 'حجز مبكّر',
    endsIn: 'ينتهي السعر خلال',
    was: 'بدلًا من',
    save: (percent: string) => `وفّر ${percent}`,
    units: { d: 'يوم', h: 'ساعة', m: 'دقيقة', s: 'ثانية' },
    ended: 'انتهى سعر الحجز المبكّر',
  },
  en: {
    badge: 'Early bird',
    endsIn: 'Price ends in',
    was: 'instead of',
    save: (percent: string) => `Save ${percent}`,
    units: { d: 'days', h: 'hrs', m: 'min', s: 'sec' },
    ended: 'The early-bird price has ended',
  },
});
