import { HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ACADEMY_CATALOG } from './academy-catalog.seed';
import { WidgetZone } from '@academyos/enums';

const ICONS = ['target', 'award', 'flame', 'book', 'chart', 'code', 'brush', 'globe', 'briefcase', 'users', 'spark'];
const ICON_LABELS: Record<string, string> = {
  target: 'هدف',
  award: 'شهادة',
  flame: 'تدريب',
  book: 'كتاب',
  chart: 'بيانات',
  code: 'برمجة',
  brush: 'تصميم',
  globe: 'لغات',
  briefcase: 'أعمال',
  users: 'مجموعات',
  spark: 'جديد',
};
const iconField = { type: 'select', label: 'الأيقونة', options: ICONS, optionLabels: ICON_LABELS, default: 'book' };

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: 'ضع [كلمة] بين قوسين مربّعين لتظهر باللون النحاسي' },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'الزر الأساسي' },
    buttonHref: { type: 'url', label: 'رابط الزر الأساسي' },
    secondaryLabel: { type: 'text', label: 'الزر الثانوي' },
    secondaryHref: { type: 'url', label: 'رابط الزر الثانوي' },
    courses: { type: 'courses', label: 'كورسات الأقواس', help: 'تظهر ثلاثة كورسات داخل الأقواس. اتركها فارغة لتظهر الأحدث.', max: 3 },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['arcade', 'center'],
      optionLabels: { arcade: 'صفّ الأقواس', center: 'رأس صفحة' },
      default: 'arcade',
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
    key: 'course-shelves',
    name: 'رفوف الكورسات',
    icon: 'layout-columns',
    maxInstances: null,
    settingsSchema: {
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'text', label: 'النص التعريفي' },
    },
    blockSchemas: {
      shelf: {
        name: 'رفّ',
        settingsSchema: {
          title: { type: 'text', label: 'عنوان الرفّ', required: true },
          href: { type: 'url', label: 'رابط العنوان', help: 'اتركه فارغًا ليفتح صفحة الكورسات' },
          courses: {
            type: 'courses',
            label: 'الكورسات',
            help: 'يظهر ثلاثة كورسات. اتركها فارغة لتظهر أحدث الكورسات دون تكرار بين الرفوف.',
            max: 9,
          },
          category: { type: 'course-category', label: 'من تصنيف', help: 'اختياري — عند ترك الكورسات فارغة تظهر أحدث كورسات هذا التصنيف.' },
        },
      },
    },
  },
  {
    key: 'discovery-band',
    name: 'شريط الاكتشاف',
    icon: 'compass',
    maxInstances: 1,
    settingsSchema: {
      title: { type: 'text', label: 'العنوان' },
      text: { type: 'textarea', label: 'النص التعريفي' },
      buttonLabel: { type: 'text', label: 'نص الزر' },
      buttonHref: { type: 'url', label: 'رابط الزر' },
    },
    blockSchemas: {
      track: {
        name: 'مسار',
        settingsSchema: {
          name: { type: 'text', label: 'اسم المسار', required: true, help: 'موضوع أو اسم مدرّس' },
          courses: { type: 'courses', label: 'الكورسات', help: 'يظهر ثلاثة كورسات.', max: 9 },
        },
      },
    },
  },
  {
    key: 'gates',
    name: 'البوّابات',
    icon: 'layout-grid',
    maxInstances: null,
    settingsSchema: {},
    blockSchemas: {
      gate: {
        name: 'بوّابة',
        settingsSchema: {
          title: { type: 'text', label: 'العنوان', required: true },
          href: { type: 'url', label: 'الرابط' },
          icon: { ...iconField, default: 'target' },
        },
      },
    },
  },
  {
    key: 'category-chips',
    name: 'شرايح الأقسام',
    icon: 'tags',
    maxInstances: null,
    settingsSchema: {
      title: { type: 'text', label: 'العنوان' },
      source: {
        type: 'select',
        label: 'مصدر الشرائح',
        options: ['categories', 'manual'],
        optionLabels: { categories: 'تصنيفات المنصّة (من «الكورسات ← التصنيفات»)', manual: 'شرائح يدوية' },
        default: 'categories',
        help: 'عند عدم وجود تصنيفات في المنصّة تظهر الشرائح اليدوية.',
      },
      categories: { type: 'categories', label: 'التصنيفات المعروضة', max: 12, help: 'اتركها فارغة لتظهر كل التصنيفات الرئيسية.' },
    },
    blockSchemas: {
      chip: {
        name: 'قسم',
        settingsSchema: {
          name: { type: 'text', label: 'اسم القسم', required: true },
          href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=بايثون' },
          icon: iconField,
        },
      },
    },
  },
];

const withSearch = <T extends { settingsSchema: Record<string, unknown>; zones?: WidgetZone[] }>(widget: T): T => ({
  ...widget,
  settingsSchema: { ...widget.settingsSchema, showSearch: { type: 'boolean', label: 'إظهار خانة البحث', default: true } },
});

const widgetCatalog = [
  ...ACADEMY_CATALOG.widgetCatalog.map((widget) => {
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
        badge: 'رحلتك تبدأ من هنا',
        title: 'كل ما تريد [تعلّمه]، في مكان واحد مرتّب',
        subtitle: 'كورسات عملية من الأساسيات حتى التطبيق، وامتحانات وتدريب يومي وشهادة، بالسرعة التي تناسبك.',
        buttonLabel: 'تصفّح الكورسات',
        buttonHref: '/courses',
        secondaryLabel: 'اعرض الباقات',
        secondaryHref: '/plans',
        courses: [],
        align: 'arcade',
      },
      blocks: [
        { type: 'quick', settings: { label: 'الكورسات', href: '/courses' } },
        { type: 'quick', settings: { label: 'الباقات', href: '/plans' } },
        { type: 'quick', settings: { label: 'التدريب اليومي', href: '/account/practice' } },
      ],
    },
    {
      widget: 'features',
      settings: { eyebrow: 'لماذا نحن', title: 'ما الذي تحصل عليه معنا' },
      blocks: [
        { type: 'feature', settings: { icon: '١', title: 'تعلّم مرتّب', text: 'دروس مقسّمة بوضوح، وتعرف دائمًا أين توقّفت وما الخطوة التالية.' } },
        { type: 'feature', settings: { icon: '٢', title: 'تدريب يومي', text: 'جلسة قصيرة كل يوم تعيد عليك ما أخطأت فيه حتى تتقنه.' } },
        { type: 'feature', settings: { icon: '٣', title: 'امتحانات حقيقية', text: 'قِس مستواك بامتحانات بتوقيت محدّد ونتائج واضحة.' } },
        { type: 'feature', settings: { icon: '٤', title: 'شهادة موثّقة', text: 'شهادة إتمام برمز تحقّق يمكن لأي جهة مراجعته.' } },
      ],
    },
    {
      widget: 'course-shelves',
      settings: { eyebrow: 'الكتالوج', title: 'الكورسات الأكثر طلبًا' },
      blocks: [
        { type: 'shelf', settings: { title: 'الأكثر شيوعًا', courses: [] } },
        { type: 'shelf', settings: { title: 'أضيف حديثًا', courses: [] } },
        { type: 'shelf', settings: { title: 'للمبتدئين', courses: [] } },
      ],
    },
    {
      widget: 'discovery-band',
      settings: {
        title: 'اختر مسارك، وابدأ اليوم',
        text: 'مسارات مرتّبة من الأساسيات حتى التطبيق العملي.',
        buttonLabel: 'كل الكورسات',
        buttonHref: '/courses',
      },
      blocks: [
        { type: 'track', settings: { name: 'للبداية', courses: [] } },
        { type: 'track', settings: { name: 'للتطوّر', courses: [] } },
      ],
    },
    {
      widget: 'category-chips',
      settings: {},
      blocks: [
        { type: 'chip', settings: { name: 'البرمجة', href: '/courses?q=برمجة', icon: 'code' } },
        { type: 'chip', settings: { name: 'البيانات', href: '/courses?q=بيانات', icon: 'chart' } },
        { type: 'chip', settings: { name: 'التصميم', href: '/courses?q=تصميم', icon: 'brush' } },
        { type: 'chip', settings: { name: 'اللغات', href: '/courses?q=لغة', icon: 'globe' } },
        { type: 'chip', settings: { name: 'الأعمال', href: '/courses?q=أعمال', icon: 'briefcase' } },
      ],
    },
    {
      widget: 'stats',
      settings: { eyebrow: 'بالأرقام', title: 'أرقام تتحدّث عنّا' },
      blocks: [
        { type: 'stat', settings: { value: '+١٠٬٠٠٠', label: 'طالب وطالبة' } },
        { type: 'stat', settings: { value: '+٥٠', label: 'كورسًا منشورًا' } },
        { type: 'stat', settings: { value: '٤٫٨', label: 'متوسط التقييم' } },
        { type: 'stat', settings: { value: '٩٥٪', label: 'نسبة رضا الطلاب' } },
      ],
    },
    {
      widget: 'steps',
      settings: { eyebrow: 'كيف تبدأ', title: 'ثلاث خطوات تفصلك عن أول درس' },
      blocks: [
        { type: 'step', settings: { title: 'اختر كورسك', text: 'تصفّح الكورسات وشاهد ما يتضمّنه كل كورس قبل الاشتراك.' } },
        { type: 'step', settings: { title: 'اشترك بسهولة', text: 'أكمل الدفع بالطريقة المناسبة لك، ويُفتح الوصول على حسابك.' } },
        { type: 'step', settings: { title: 'تعلّم وتقدّم', text: 'تابع دروسك وتدرّب كل يوم، واحصل على شهادتك عند الإتمام.' } },
      ],
    },
    {
      widget: 'gates',
      settings: {},
      blocks: [
        { type: 'gate', settings: { title: 'ابدأ مهارة جديدة', href: '/courses', icon: 'target' } },
        { type: 'gate', settings: { title: 'وفّر مع الباقات', href: '/plans', icon: 'award' } },
        { type: 'gate', settings: { title: 'تدرّب كل يوم', href: '/account/practice', icon: 'flame' } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر ما [يناسبك]', planIds: [], placement: 'center', width: 'auto' },
      blocks: [],
    },
    {
      widget: 'testimonials',
      settings: { eyebrow: 'آراء حقيقية', title: 'ماذا يقول طلابنا' },
      blocks: [
        { type: 'quote', settings: { text: 'شرح واضح وتطبيق مباشر، وأنهيت أول مشروع لي في الأسبوع الثالث.', name: 'سارة محمود', role: 'طالبة' } },
        { type: 'quote', settings: { text: 'التدريب اليومي ساعدني على تثبيت ما أتعلّمه أولًا بأول.', name: 'عمر فتحي', role: 'طالب' } },
        { type: 'quote', settings: { text: 'أعرف دائمًا أين توقّفت وما الخطوة التالية، وهذا ما كنت أحتاج إليه.', name: 'منى خالد', role: 'طالبة' } },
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
      settings: { title: 'أول درس لك [ينتظرك]', subtitle: 'أنشئ حسابك وابدأ اليوم.', buttonLabel: 'ابدأ الآن', buttonHref: '/courses', tone: 'ink' },
      blocks: [],
    },
  ],
};

export const RIWAQ_CATALOG = {
  ...ACADEMY_CATALOG,
  key: 'riwaq',
  name: 'رواق',
  description: 'قالب كتالوج للمنصّات كثيرة الكورسات: رفوف مرتّبة وبحث وأقسام، ويتكيّف تلقائيًّا مع الكتالوج الصغير.',

  layoutKey: 'riwaq',
  layoutVersion: 'v1',

  designTokens: {
    colors: {
      primary: '#0f5c54',
      onPrimary: '#fff8ea',
      bg: '#faf6ee',
      surface: '#f2ebdd',
      ink: '#16211e',
      muted: '#62695f',
      line: '#e2d8c4',
    },
    fonts: { body: 'tajawal', heading: 'noto-kufi' },
    radii: { sm: '6px', md: '10px', lg: '16px' },
    spacing: { section: '84px', gutter: '24px' },
    shadows: { card: '0 1px 0 rgb(22 33 30 / 6%), 0 18px 34px -24px rgb(22 33 30 / 34%)' },
  },

  widgetCatalog,

  pages: ACADEMY_CATALOG.pages.map((page) => {
    if (page.key === HOME_PAGE_KEY) return HOME;
    if (page.key !== HEADER_GROUP_KEY) return page;
    return {
      ...page,
      sections: [
        { widget: 'announcement-bar', settings: { text: 'انضمّ الآن وابدأ أول درس اليوم', href: '/courses', dismissible: true, marquee: false }, blocks: [] },
        ...page.sections.map((section) => ({ ...section, settings: { ...section.settings, showSearch: true } })),
      ],
    };
  }),
};
