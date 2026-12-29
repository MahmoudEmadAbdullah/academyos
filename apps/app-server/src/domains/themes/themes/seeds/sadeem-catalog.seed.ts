import { HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: 'ضع [كلمة] بين قوسين مربّعين لتظهر بالتدرّج وتحتها خطّ' },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'نص زر البحث' },
    courses: { type: 'courses', label: 'كورسات المروحة', help: 'تظهر خمسة كورسات. اتركها فارغة لتظهر الأحدث.', max: 5 },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['sky', 'center'],
      optionLabels: { sky: 'الأفق والبحث', center: 'رأس صفحة' },
      default: 'sky',
    },
  },
  blockSchemas: {
    quick: {
      name: 'رابط سريع',
      settingsSchema: {
        label: { type: 'text', label: 'النصّ', required: true },
        href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=بايثون' },
      },
    },
  },
};

const NEW_WIDGETS = [
  {
    key: 'course-posters',
    name: 'لوحات الكورسات',
    icon: 'layout-grid',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'text', label: 'النص التعريفي' },
      courses: { type: 'courses', label: 'الكورسات', help: 'اتركها فارغة لتظهر أحدث الكورسات.', max: 24 },
      category: { type: 'course-category', label: 'من تصنيف', help: 'اختياري — عند ترك الكورسات فارغة تظهر أحدث كورسات هذا التصنيف (والمرحلة تشمل صفوفها).' },
      buttonLabel: { type: 'text', label: 'نص الزر' },
      buttonHref: { type: 'url', label: 'رابط الزر' },
    },
    blockSchemas: {},
  },
  {
    key: 'course-spotlight',
    name: 'الكورس المميّز',
    icon: 'star',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      courses: { type: 'courses', label: 'الكورس', help: 'اتركه فارغًا ليظهر أحدث كورس.', max: 1 },
      buttonLabel: { type: 'text', label: 'نص الزر' },
    },
    blockSchemas: {},
  },
  {
    key: 'constellation-steps',
    name: 'خطوات الكوكبة',
    icon: 'stars',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'text', label: 'النص التعريفي' },
    },
    blockSchemas: {
      step: {
        name: 'خطوة',
        settingsSchema: {
          title: { type: 'text', label: 'العنوان', required: true },
          text: { type: 'textarea', label: 'الوصف' },
        },
      },
    },
  },
];

const withSearch = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T => ({
  ...widget,
  settingsSchema: { ...widget.settingsSchema, showSearch: { type: 'boolean', label: 'إظهار خانة البحث', default: true } },
});

const widgetCatalog = [
  ...ADWAA_CATALOG.widgetCatalog.map((widget) => {
    if (widget.key === 'hero') return HERO;
    if (widget.key === 'site-header') return withSearch(widget as never);
    return widget;
  }),
  ...NEW_WIDGETS,
];

const HOME = {
  key: HOME_PAGE_KEY,
  title: 'الرئيسية',
  slug: '/',
  sections: [
    {
      widget: 'hero',
      settings: {
        badge: 'كل نجمة درس أنجزته',
        title: 'ارسم [طريقك] نجمة بعد نجمة',
        subtitle: 'كورسات عملية مرتّبة، وتدريب يومي، وامتحانات، وشهادة تثبت ما وصلت إليه.',
        buttonLabel: 'ابحث',
        courses: [],
        align: 'sky',
      },
      blocks: [
        { type: 'quick', settings: { label: 'البرمجة', href: '/courses?q=برمجة' } },
        { type: 'quick', settings: { label: 'البيانات', href: '/courses?q=بيانات' } },
        { type: 'quick', settings: { label: 'التصميم', href: '/courses?q=تصميم' } },
        { type: 'quick', settings: { label: 'اللغات', href: '/courses?q=لغة' } },
      ],
    },
    {
      widget: 'course-posters',
      settings: { eyebrow: 'الكتالوج', title: 'لوحات [المعرفة]', subtitle: 'لكل كورس لوحة لا تتكرّر.', courses: [], buttonLabel: 'كل الكورسات', buttonHref: '/courses' },
      blocks: [],
    },
    {
      widget: 'course-spotlight',
      settings: { eyebrow: 'الكورس المميّز', courses: [], buttonLabel: 'تفاصيل الكورس' },
      blocks: [],
    },
    {
      widget: 'stats',
      settings: {},
      blocks: [
        { type: 'stat', settings: { value: '+١٠٬٠٠٠', label: 'طالب وطالبة' } },
        { type: 'stat', settings: { value: '+٥٠', label: 'كورسًا منشورًا' } },
        { type: 'stat', settings: { value: '٤٫٨', label: 'متوسط التقييم' } },
        { type: 'stat', settings: { value: '٩٥٪', label: 'نسبة رضا الطلاب' } },
      ],
    },
    {
      widget: 'constellation-steps',
      settings: { eyebrow: 'كيف تتقدّم', title: 'كل درس نجمة في [كوكبتك]', subtitle: 'ترى رحلتك كاملة: ما أنجزته يضيء، وما تبقّى ينتظرك.' },
      blocks: [
        { type: 'step', settings: { title: 'اختر كورسك', text: 'تصفّح الكورسات وشاهد محتواها قبل الاشتراك.' } },
        { type: 'step', settings: { title: 'أضئ نجومك', text: 'أتمم الدروس وتدرّب كل يوم ليكتمل مسارك.' } },
        { type: 'step', settings: { title: 'أكمل كوكبتك', text: 'احصل على شهادة برمز يمكن التحقّق منه.' } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر [مدارك]', planIds: [], placement: 'center', width: 'auto' },
      blocks: [],
    },
    {
      widget: 'testimonials',
      settings: { eyebrow: 'آراء حقيقية', title: 'ماذا يقول طلابنا' },
      blocks: [
        { type: 'quote', settings: { text: 'أنهيت أول مشروع لي في الأسبوع الثالث، ورأيت تقدّمي يكتمل أمامي.', name: 'سارة محمود', role: 'طالبة', featured: true } },
        { type: 'quote', settings: { text: 'التدريب اليومي ساعدني على تثبيت ما أتعلّمه أولًا بأول.', name: 'عمر فتحي', role: 'طالب' } },
        { type: 'quote', settings: { text: 'أعرف دائمًا أين توقّفت وما الخطوة التالية.', name: 'منى خالد', role: 'طالبة' } },
      ],
    },
    {
      widget: 'blog-posts',
      settings: { eyebrow: 'المدوّنة', title: 'أحدث المقالات', limit: 3, layout: 'grid', showExcerpt: true, showMeta: true },
      blocks: [],
    },
    {
      widget: 'faq',
      settings: { title: 'الأسئلة الشائعة' },
      blocks: [
        { type: 'question', settings: { question: 'هل أحصل على شهادة؟', answer: 'نعم، عند إتمام دروس الكورس الذي يقدّم شهادة، برمز يمكن التحقّق منه.' } },
        { type: 'question', settings: { question: 'كيف أدفع؟', answer: 'تظهر طرق الدفع المتاحة في صفحة إتمام الشراء.' } },
        { type: 'question', settings: { question: 'هل يمكنني المتابعة من الهاتف؟', answer: 'نعم، يعمل الموقع على الهاتف والكمبيوتر، ويُحفظ تقدّمك في حسابك.' } },
      ],
    },
    {
      widget: 'cta',
      settings: { title: 'أول نجمة لك [تنتظرك]', subtitle: 'أنشئ حسابك وابدأ اليوم.', buttonLabel: 'ابدأ الآن', buttonHref: '/courses', tone: 'ink' },
      blocks: [],
    },
  ],
};

const withoutPhotos = <T,>(value: T): T => {
  if (Array.isArray(value)) return value.map(withoutPhotos) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => !(typeof item === 'string' && item.startsWith('asset://adwaa-')))
        .map(([key, item]) => [key, withoutPhotos(item)]),
    ) as T;
  }
  return value;
};

export const SADEEM_CATALOG = {
  ...ADWAA_CATALOG,
  key: 'sadeem',
  name: 'سديم',
  description: 'قالب سماوي بلا صور: لوحة مولّدة لكل كورس، وبحث متوهّج في الواجهة، وتقدّم يُرسم كوكبة من النجوم.',

  layoutKey: 'sadeem',
  layoutVersion: 'v1',

  designTokens: {
    colors: {
      primary: '#7a5cff',
      onPrimary: '#ffffff',
      bg: '#0d0a1e',
      surface: '#171230',
      ink: '#f4f1ff',
      muted: '#aea7cc',
      line: '#2d2552',
    },
    fonts: { body: 'almarai', heading: 'cairo' },
    radii: { sm: '12px', md: '20px', lg: '32px' },
    spacing: { section: '92px', gutter: '24px' },
    shadows: { card: '0 30px 70px -34px rgb(0 0 0 / 80%)' },
  },

  widgetCatalog,

  pages: ADWAA_CATALOG.pages.map((page) => {
    if (page.key === HOME_PAGE_KEY) return HOME;
    if (page.key !== HEADER_GROUP_KEY) return withoutPhotos(page);
    return {
      ...page,
      sections: [
        { widget: 'announcement-bar', settings: { text: 'انضمّ الآن وابدأ أول درس اليوم', href: '/courses', dismissible: true, marquee: false }, blocks: [] },
        ...page.sections.map((section) => ({ ...section, settings: { ...section.settings, showSearch: true } })),
      ],
    };
  }),
};
