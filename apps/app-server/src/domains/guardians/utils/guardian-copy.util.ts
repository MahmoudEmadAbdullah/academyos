import { SupportedLocale } from 'src/shared/constants';

export interface ResultCopyInput {
  student: string;
  exam: string;
  platform: string;
  contact: string;
  score: number;
  maxScore: number;
}

export interface MonthlyCopyInput {
  student: string;
  platform: string;
  contact: string;
  month: string;
  exams: number;
  average: number | null;
  practiceDays: number;
}

export interface GuardianCopy {
  subject: string;
  title: string;
  lines: string[];
}

export function guardianContact(phone: string | null | undefined, siteUrl: string): string {
  if (!phone) return siteUrl;
  return phone.startsWith('+20') ? `0${phone.slice(3)}` : phone;
}

const contactLine = (input: { platform: string; contact: string }, locale: SupportedLocale) =>
  locale === 'ar' ? `للاستفسار يُرجى التواصل مع ${input.platform} على: ${input.contact}` : `For questions, please contact ${input.platform} at: ${input.contact}`;

const pct = (value: number, locale: SupportedLocale) => new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', { style: 'percent', maximumFractionDigits: 0 }).format(value);
const num = (value: number, locale: SupportedLocale) => new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 }).format(value);

export function resultCopy(input: ResultCopyInput, locale: SupportedLocale): GuardianCopy {
  const score = `${num(input.score, locale)} / ${num(input.maxScore, locale)}`;
  return locale === 'ar'
    ? {
        subject: `نتيجة ${input.student} في «${input.exam}»`,
        title: `نتيجة ${input.student}`,
        lines: [
          `حصل ${input.student} على ${score} في «${input.exam}» على منصّة ${input.platform}.`,
          contactLine(input, locale),
          'تصلكم هذه الرسالة لأنكم مسجّلون وليًّا لأمر الطالب.',
        ],
      }
    : {
        subject: `${input.student}'s result in "${input.exam}"`,
        title: `${input.student}'s result`,
        lines: [
          `${input.student} scored ${score} in "${input.exam}" on ${input.platform}.`,
          contactLine(input, locale),
          "You receive this message because you are registered as the student's parent.",
        ],
      };
}

export function resultTemplateParams(input: ResultCopyInput, locale: SupportedLocale): string[] {
  return [input.student, input.exam, input.platform, num(input.score, locale), num(input.maxScore, locale), input.contact];
}

export function monthlyCopy(input: MonthlyCopyInput, locale: SupportedLocale): GuardianCopy {
  const ar = locale === 'ar';
  const exams = ar
    ? input.exams
      ? `أدّى ${num(input.exams, locale)} امتحانًا مصحّحًا${input.average === null ? '' : ` بمتوسّط ${pct(input.average, locale)}`}.`
      : 'لم يؤدِّ امتحانات مصحّحة هذا الشهر.'
    : input.exams
      ? `Took ${num(input.exams, locale)} graded exam(s)${input.average === null ? '' : ` with an average of ${pct(input.average, locale)}`}.`
      : 'Took no graded exams this month.';
  const practice = ar ? `تدرّب ${num(input.practiceDays, locale)} يومًا على التدريب اليومي.` : `Practised on ${num(input.practiceDays, locale)} day(s).`;
  return ar
    ? { subject: `ملخّص ${input.student} لشهر ${input.month}`, title: `ملخّص شهر ${input.month}`, lines: [`ملخّص ${input.student} على منصّة ${input.platform}:`, exams, practice, contactLine(input, locale)] }
    : { subject: `${input.student}'s summary for ${input.month}`, title: `${input.month} summary`, lines: [`${input.student}'s summary on ${input.platform}:`, exams, practice, contactLine(input, locale)] };
}

export function monthlyTemplateParams(input: MonthlyCopyInput, locale: SupportedLocale): string[] {
  return [
    input.student,
    input.month,
    input.platform,
    num(input.exams, locale),
    input.average === null ? '—' : pct(input.average, locale),
    num(input.practiceDays, locale),
    input.contact,
  ];
}

export function previousMonth(day: string): string {
  const [year, month] = day.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}

