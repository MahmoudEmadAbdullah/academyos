import { WidgetZone } from '@academyos/enums';

export const HOME_PAGE_KEY = 'home';

export const ACCOUNT_PAGE_KEY = 'account';

export const DEFAULT_LAYOUT_KEY = 'academy';
export const DEFAULT_LAYOUT_VERSION = 'v1';

export const LAYOUT_VERSION_PATTERN = /^v\d+$/;
export const LAYOUT_KEY_PATTERN = /^[a-z][a-z0-9-]*$/;

export const PREVIEW_TOKEN_TTL = '30m';

export const MAX_SECTIONS_PER_PAGE = 40;
export const MAX_BLOCKS_PER_SECTION = 30;

export const TEMPLATE_LOCKED_WIDGETS: Readonly<Record<string, string>> = {
  blog: 'blog-feed',
  article: 'article-body',
};
export const isLockedSection = (pageKey: string, widget: string): boolean => TEMPLATE_LOCKED_WIDGETS[pageKey] === widget;
export const isTemplateOnlyWidget = (widget: string): boolean => Object.values(TEMPLATE_LOCKED_WIDGETS).includes(widget);

export const HEADER_GROUP_KEY = 'header-group';
export const FOOTER_GROUP_KEY = 'footer-group';

export const GROUP_SLUG_PREFIX = '@';

export const zoneOfPage = (pageKey: string): WidgetZone =>
  pageKey === HEADER_GROUP_KEY ? WidgetZone.HEADER : pageKey === FOOTER_GROUP_KEY ? WidgetZone.FOOTER : WidgetZone.MAIN;

export const MAIN_GROUP_KEY = 'main';

export const DEFAULT_GROUPS_ORDER = [HEADER_GROUP_KEY, MAIN_GROUP_KEY, FOOTER_GROUP_KEY];

export const THEME_SHOWCASE_DEFAULTS: Record<
  string,
  { nameEn: string; descriptionEn: string; tags: { ar: string; en: string }[] }
> = {
  'academy-classic': {
    nameEn: 'Academy',
    descriptionEn: 'A clean, bright theme for learning platforms — a welcoming hero, features, courses and a clear call to sign up.',
    tags: [
      { ar: 'مدرّس مستقل', en: 'Solo teacher' },
      { ar: 'مراكز الدروس', en: 'Tutoring centers' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
  adwaa: {
    nameEn: 'Adwaa',
    descriptionEn: 'A dark theme with a golden touch for academies led by their trainers: full-bleed photos, and programs shown as posters.',
    tags: [
      { ar: 'أكاديميات', en: 'Academies' },
      { ar: 'برامج احترافية', en: 'Professional programs' },
      { ar: 'داكن', en: 'Dark' },
    ],
  },
  riwaq: {
    nameEn: 'Riwaq',
    descriptionEn: 'A catalog theme for platforms with many courses: organized shelves, search and categories, and it adapts on its own to a small catalog.',
    tags: [
      { ar: 'كتالوج كبير', en: 'Large catalogs' },
      { ar: 'مراكز تعليمية', en: 'Learning centers' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
  sadeem: {
    nameEn: 'Sadeem',
    descriptionEn: 'A celestial theme with no photos needed: a generated artwork for every course, a glowing search up front, and progress drawn as a constellation of stars.',
    tags: [
      { ar: 'مهارات وتقنية', en: 'Skills & tech' },
      { ar: 'بلا صور', en: 'No photos needed' },
      { ar: 'داكن', en: 'Dark' },
    ],
  },
  athar: {
    nameEn: 'Athar',
    descriptionEn: 'A bright, luminous theme: people framed in slanted capsules, a feature board built from the product itself, and a prominent search up front.',
    tags: [
      { ar: 'أكاديميات', en: 'Academies' },
      { ar: 'بصور الناس', en: 'Photo-led' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
  naqsh: {
    nameEn: 'Naqsh',
    descriptionEn: 'A light theme carved into the page: layered openings in your platform colour, an engraved headline, and student progress drawn as a marble rolling through a groove.',
    tags: [
      { ar: 'أكاديميات', en: 'Academies' },
      { ar: 'بعمق حقيقي', en: 'Real depth' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
  hessa: {
    nameEn: 'Hessa',
    descriptionEn: 'A theme for school teachers: students pick their grade, a weekly class timetable, a virtual-classroom section, and your numbers on stickers in your platform colour.',
    tags: [
      { ar: 'مدارس', en: 'Schools' },
      { ar: 'جدول حصص', en: 'Class timetable' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
  matn: {
    nameEn: 'Matn',
    descriptionEn: 'A theme for professional academies, laid out like a finely printed book: covers in frames, numbered margin notes, outlined numerals, and a reading ribbon that follows each student\'s progress.',
    tags: [
      { ar: 'أكاديميات مهنية', en: 'Professional academies' },
      { ar: 'كتابي', en: 'Editorial' },
      { ar: 'فاتح', en: 'Light' },
    ],
  },
};
