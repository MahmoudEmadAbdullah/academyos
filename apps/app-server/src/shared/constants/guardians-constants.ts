import { GuardianMessageKind } from '@academyos/enums';

export const GUARDIAN_OPT_OUT_WORDS = ['ايقاف', 'إيقاف', 'وقف', 'stop', 'unsubscribe'];

export const GUARDIAN_RESULTS_WINDOW_DAYS = 3;

export const GUARDIAN_TEMPLATE_DEFAULTS: Record<GuardianMessageKind, string> = {
  [GuardianMessageKind.EXAM_RESULT]: 'academyos_exam_result',
  [GuardianMessageKind.MONTHLY]: 'academyos_monthly_report',
};

export const GUARDIAN_NAME_MAX = 80;

export const GUARDIAN_TEMPLATE_BODIES: Record<GuardianMessageKind, Record<'ar' | 'en', { body: string; example: string[] }>> = {
  [GuardianMessageKind.EXAM_RESULT]: {
    ar: {
      body: 'نتيجة {{1}} في «{{2}}» على منصّة {{3}}: {{4}} من {{5}}.\nللاستفسار يُرجى التواصل مع المنصّة على: {{6}}\nلإيقاف هذه الرسائل أرسل «إيقاف».',
      example: ['أحمد محمود', 'امتحان الفصل الثالث', 'أكاديمية النور', '17.5', '20', '01012345678'],
    },
    en: {
      body: "{{1}}'s result in \"{{2}}\" on {{3}}: {{4}} out of {{5}}.\nFor questions, please contact the platform at: {{6}}\nTo stop these messages, reply STOP.",
      example: ['Ahmed Mahmoud', 'Chapter 3 exam', 'Al Nour Academy', '17.5', '20', '01012345678'],
    },
  },
  [GuardianMessageKind.MONTHLY]: {
    ar: {
      body: 'ملخّص {{1}} لشهر {{2}} على منصّة {{3}}:\nالامتحانات المصحّحة: {{4}} — المتوسّط: {{5}} — أيام التدريب: {{6}}.\nللاستفسار يُرجى التواصل مع المنصّة على: {{7}}\nلإيقاف هذه الرسائل أرسل «إيقاف».',
      example: ['أحمد محمود', 'أكتوبر', 'أكاديمية النور', '3', '82%', '12', '01012345678'],
    },
    en: {
      body: "{{1}}'s summary for {{2}} on {{3}}:\nGraded exams: {{4}} — Average: {{5}} — Practice days: {{6}}.\nFor questions, please contact the platform at: {{7}}\nTo stop these messages, reply STOP.",
      example: ['Ahmed Mahmoud', 'October', 'Al Nour Academy', '3', '82%', '12', '01012345678'],
    },
  },
};

export const GUARDIAN_LINK_LIMITS = {
  perStudent: 4,
  requestsPerDay: 5,
  reason: 300,
} as const;

export const GUARDIAN_PAGE_PATH = '/guardian';

export const GUARDIAN_REPORT_TIME = { default: '20:30', from: '18:00', to: '21:00' } as const;
export const GUARDIAN_REPORT_MAX_WINDOW_DAYS = 7;
export const GUARDIAN_REPORT_DUE_HOURS = 24;
export const GUARDIAN_REPORT_HISTORY = 30;

