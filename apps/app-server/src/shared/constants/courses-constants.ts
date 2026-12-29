import { INSTRUCTORS_PAGE_PATH } from '@academyos/constants';
import { CourseCatalogPreset, LessonKind } from '@academyos/enums';

export const LESSON_MEDIA_KIND: Partial<Record<LessonKind, string>> = {
  [LessonKind.VIDEO]: 'video',
  [LessonKind.FILE]: 'document',
};

export const MAX_SECTION_DEPTH = 2;

export const COURSE_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const JOIN_CODE_LENGTH = 8;
export const JOIN_CODE_MAX_USES_LIMIT = 5000;

export const LESSON_COMPLETION_RATIO = 0.95;

export const MAX_PLAYBACK_RATE = 2;

export const PROGRESS_GRACE_SEC = 15;

export const MAX_WATCH_RANGES = 200;

export const VIEW_BUCKETS = 60;

export const MAX_PLAY_SEGMENTS = 200;

export const MAX_LESSON_CHECKPOINTS = 20;
export const CHECKPOINT_MIN_OPTIONS = 2;
export const CHECKPOINT_MAX_OPTIONS = 6;
export const CHECKPOINT_QUESTION_MAX = 500;
export const CHECKPOINT_OPTION_MAX = 200;

export const CHECKPOINT_MIN_GAP_SEC = 5;

export const CHECKPOINT_MAX_STORED_CHOICES = 20;

export const CHECKPOINT_REPORT_LIMIT = 500;

export const CERTIFICATE_CODE_ALPHABET = JOIN_CODE_ALPHABET;

export const CERTIFICATE_CODE_LENGTH = 12;

export const CERTIFICATE_CODE_GROUP = 4;

export const CERTIFICATE_NAME_MAX = 80;

export const MAX_STUDENT_INVITES = 500;

export const COURSE_REVIEW_COMMENT_MAX = 600;

export const COURSE_REVIEWS_PAGE_SIZE = 10;

export const SCHEDULE_TEMPLATE_LIMITS = {
  title: 120,
  slots: 14,
  holidays: 60,
  maxDays: 366,
  maxSessions: 400,
} as const;

export const SCHEDULE_BOARD_LIMITS = {
  title: 80,
  name: 80,
  terms: 120,
  steps: [15, 30, 45, 60] as readonly number[],
  gaps: [0, 5, 10, 15] as readonly number[],
  breaks: 4,
  entries: 400,
  demand: 60,
  demandSessions: 14,
  suggestions: 6,
} as const;

export const SESSION_REMIND_BEFORE_MIN = 60;

export const SESSION_REMIND_MAX_RECIPIENTS = 3000;

export const SCHEDULE_MAX_RANGE_DAYS = 75;

export const instructorPath = (slug: string): string => `${INSTRUCTORS_PAGE_PATH}/${slug}`;

export interface CategoryText {
  ar: string;
  en: string;
}

export interface CategoryLevelLabels {
  one: CategoryText;
  two: CategoryText;
}

export const CATEGORY_LEVEL_LABELS: Record<CourseCatalogPreset, CategoryLevelLabels> = {
  [CourseCatalogPreset.NONE]: { one: { ar: 'التصنيف', en: 'Category' }, two: { ar: 'التصنيف الفرعي', en: 'Subcategory' } },
  [CourseCatalogPreset.SCHOOL]: { one: { ar: 'المرحلة', en: 'Stage' }, two: { ar: 'الصف', en: 'Grade' } },
  [CourseCatalogPreset.TOPICS]: { one: { ar: 'التصنيف', en: 'Category' }, two: { ar: 'التصنيف الفرعي', en: 'Subcategory' } },
};

export const CATEGORY_ICONS = [
  'book',
  'school',
  'backpack',
  'pencil',
  'calculator',
  'atom',
  'flask',
  'dna',
  'globe',
  'language',
  'quran',
  'history',
  'code',
  'chart',
  'brush',
  'music',
  'camera',
  'briefcase',
  'heart',
  'star',
  'target',
  'trophy',
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export interface CategoryPresetGrade {
  slug: string;
  name: CategoryText;
  short: CategoryText;
}

export interface CategoryPresetStage {
  key: string;
  slug: string;
  name: CategoryText;
  icon: CategoryIcon;
  grades: CategoryPresetGrade[];
}

const grade = (stage: string, n: number, ar: string, shortAr: string, en: string, shortEn: string): CategoryPresetGrade => ({
  slug: `${stage}-${n}`,
  name: { ar, en },
  short: { ar: shortAr, en: shortEn },
});

export const SCHOOL_STAGES: CategoryPresetStage[] = [
  {
    key: 'primary',
    slug: 'primary',
    name: { ar: 'المرحلة الابتدائية', en: 'Primary stage' },
    icon: 'backpack',
    grades: [
      grade('primary', 1, 'الصف الأول الابتدائي', 'أولى ابتدائي', 'Primary 1', 'P1'),
      grade('primary', 2, 'الصف الثاني الابتدائي', 'ثانية ابتدائي', 'Primary 2', 'P2'),
      grade('primary', 3, 'الصف الثالث الابتدائي', 'ثالثة ابتدائي', 'Primary 3', 'P3'),
      grade('primary', 4, 'الصف الرابع الابتدائي', 'رابعة ابتدائي', 'Primary 4', 'P4'),
      grade('primary', 5, 'الصف الخامس الابتدائي', 'خامسة ابتدائي', 'Primary 5', 'P5'),
      grade('primary', 6, 'الصف السادس الابتدائي', 'سادسة ابتدائي', 'Primary 6', 'P6'),
    ],
  },
  {
    key: 'prep',
    slug: 'prep',
    name: { ar: 'المرحلة الإعدادية', en: 'Preparatory stage' },
    icon: 'pencil',
    grades: [
      grade('prep', 1, 'الصف الأول الإعدادي', 'أولى إعدادي', 'Preparatory 1', 'Prep 1'),
      grade('prep', 2, 'الصف الثاني الإعدادي', 'ثانية إعدادي', 'Preparatory 2', 'Prep 2'),
      grade('prep', 3, 'الصف الثالث الإعدادي', 'ثالثة إعدادي', 'Preparatory 3', 'Prep 3'),
    ],
  },
  {
    key: 'secondary',
    slug: 'secondary',
    name: { ar: 'المرحلة الثانوية', en: 'Secondary stage' },
    icon: 'school',
    grades: [
      grade('secondary', 1, 'الصف الأول الثانوي', 'أولى ثانوي', 'Secondary 1', 'Sec 1'),
      grade('secondary', 2, 'الصف الثاني الثانوي', 'ثانية ثانوي', 'Secondary 2', 'Sec 2'),
      grade('secondary', 3, 'الصف الثالث الثانوي', 'ثالثة ثانوي', 'Secondary 3', 'Sec 3'),
    ],
  },
];

export const COURSES_PAGE_PATH = '/courses';
export const CATEGORY_QUERY_PARAM = 'category';
export const categoryPath = (slug: string): string => `${COURSES_PAGE_PATH}?${CATEGORY_QUERY_PARAM}=${encodeURIComponent(slug)}`;
