import { PlatformAction } from '@academyos/enums';

export const SUBDOMAIN_CHANGE_COOLDOWN_DAYS = 30;

export const SUBDOMAIN_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const PLATFORM_LEGAL_KEYS = ['privacy', 'terms'] as const;

export type PlatformLegalKey = (typeof PLATFORM_LEGAL_KEYS)[number];

export const PLATFORM_LEGAL_PATHS: Record<PlatformLegalKey, string> = { privacy: '/privacy', terms: '/terms' };

// Granting a write action also grants its matching read action.
export const IMPLIED_PLATFORM_READS: Partial<Record<PlatformAction, PlatformAction>> = {
  [PlatformAction.PLATFORM_SETTINGS_WRITE]: PlatformAction.PLATFORM_SETTINGS_READ,
  [PlatformAction.PLATFORM_DOMAINS_WRITE]: PlatformAction.PLATFORM_DOMAINS_READ,
  [PlatformAction.PLATFORM_LANGUAGES_WRITE]: PlatformAction.PLATFORM_LANGUAGES_READ,
  [PlatformAction.PLATFORM_MEDIA_WRITE]: PlatformAction.PLATFORM_MEDIA_READ,
  [PlatformAction.PLATFORM_THEME_WRITE]: PlatformAction.PLATFORM_THEME_READ,
  [PlatformAction.PLATFORM_MEMBERS_WRITE]: PlatformAction.PLATFORM_MEMBERS_READ,
  [PlatformAction.PLATFORM_STUDENTS_WRITE]: PlatformAction.PLATFORM_STUDENTS_READ,
  [PlatformAction.PLATFORM_COURSES_WRITE]: PlatformAction.PLATFORM_COURSES_READ,
  [PlatformAction.PLATFORM_PAYMENTS_WRITE]: PlatformAction.PLATFORM_PAYMENTS_READ,
  [PlatformAction.PLATFORM_PAYMENTS_REVIEW]: PlatformAction.PLATFORM_PAYMENTS_READ,
  [PlatformAction.PLATFORM_EXAMS_WRITE]: PlatformAction.PLATFORM_EXAMS_READ,
  [PlatformAction.PLATFORM_EXAMS_GRADE]: PlatformAction.PLATFORM_EXAMS_READ,
  [PlatformAction.PLATFORM_EXAMS_SCAN]: PlatformAction.PLATFORM_EXAMS_READ,
  [PlatformAction.PLATFORM_EXAMS_RESULTS]: PlatformAction.PLATFORM_EXAMS_READ,
  [PlatformAction.PLATFORM_GUARDIAN_LINKS]: PlatformAction.PLATFORM_STUDENTS_READ,
  [PlatformAction.PLATFORM_OFFERS_WRITE]: PlatformAction.PLATFORM_OFFERS_READ,
  [PlatformAction.PLATFORM_REVIEWS_MODERATE]: PlatformAction.PLATFORM_REVIEWS_READ,
  [PlatformAction.PLATFORM_SCHEDULE_WRITE]: PlatformAction.PLATFORM_SCHEDULE_READ,
  [PlatformAction.PLATFORM_SCHEDULE_MANAGE]: PlatformAction.PLATFORM_SCHEDULE_READ,
  [PlatformAction.PLATFORM_ATTENDANCE_EDIT]: PlatformAction.PLATFORM_ATTENDANCE_READ,
  [PlatformAction.PLATFORM_GUARDIAN_REPORTS]: PlatformAction.PLATFORM_STUDENTS_READ,
  [PlatformAction.PLATFORM_LEGAL_WRITE]: PlatformAction.PLATFORM_LEGAL_READ,
  [PlatformAction.PLATFORM_WHATSAPP_WRITE]: PlatformAction.PLATFORM_WHATSAPP_READ,
  [PlatformAction.PLATFORM_COMMUNITY_WRITE]: PlatformAction.PLATFORM_COMMUNITY_READ,
  [PlatformAction.PLATFORM_BLOG_WRITE]: PlatformAction.PLATFORM_BLOG_READ,
  [PlatformAction.PLATFORM_BLOG_PUBLISH]: PlatformAction.PLATFORM_BLOG_READ,
  [PlatformAction.PLATFORM_TUITION_MANAGE]: PlatformAction.PLATFORM_TUITION_COLLECT,
};

export const ADMIN_DOMAIN_FILTERS = ['verified', 'unverified', 'enabled', 'disabled', 'ssl', 'noSsl'] as const;
