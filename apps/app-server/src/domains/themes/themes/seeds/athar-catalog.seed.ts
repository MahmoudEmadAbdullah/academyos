import { HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';

const PHOTO = { student: 'asset://adwaa-9.jpg', smile: 'asset://adwaa-5.jpg', mentor: 'asset://adwaa-1.jpg', suit: 'asset://adwaa-2.jpg' };

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: 'ضع [كلمة] بين قوسين مربّعين لتظهر بالتدرّج في سطر مستقل' },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'نص زر البحث' },
    quickLabel: { type: 'text', label: 'عنوان الروابط السريعة' },
    image1: { type: 'media', label: 'الصورة الأولى' },
    image2: { type: 'media', label: 'الصورة الوسطى' },
    image3: { type: 'media', label: 'الصورة الثالثة' },
    cardTitle: { type: 'text', label: 'البطاقة الطافية: العنوان' },
    cardNote: { type: 'text', label: 'البطاقة الطافية: السطر الثاني' },
    noticeTitle: { type: 'text', label: 'التنبيه الطافي: العنوان' },
    noticeText: { type: 'text', label: 'التنبيه الطافي: النص' },
    rating: { type: 'number', label: 'التقييم المعروض', help: 'اتركه فارغًا لإخفائه', min: 0, max: 5 },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['split', 'center'],
      optionLabels: { split: 'الكبسولات والبحث', center: 'رأس صفحة' },
      default: 'split',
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
    key: 'feature-bento',
    name: 'لوحة المزايا',
    icon: 'layout-grid',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'text', label: 'النص التعريفي' },
      courses: { type: 'courses', label: 'كورسات بطاقة التقدّم', help: 'تظهر ثلاثة كورسات بشريط تقدّم للعرض فقط.', max: 3 },
    },
    blockSchemas: {
      tile: {
        name: 'خانة',
        settingsSchema: {
          kind: {
            type: 'select',
            label: 'النوع',
            options: ['courses', 'streak', 'number', 'certificate'],
            optionLabels: { courses: 'تقدّم الكورسات', streak: 'تدريب يومي', number: 'رقم', certificate: 'شهادة' },
            default: 'number',
          },
          value: { type: 'text', label: 'الرقم' },
          title: { type: 'text', label: 'العنوان', required: true },
          text: { type: 'text', label: 'الوصف' },
          image: { type: 'media', label: 'الصورة (الشهادة)' },
          caption: { type: 'text', label: 'نص البطاقة الصغيرة (الشهادة)' },
          code: { type: 'text', label: 'الرمز (الشهادة)' },
        },
      },
    },
  },
  {
    key: 'course-posters',
    name: 'شبكة الكورسات',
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
    name: 'العرض المميّز',
    icon: 'star',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      courses: { type: 'courses', label: 'الكورس', help: 'اتركه فارغًا ليظهر أحدث كورس. يظهر العدّاد عند وجود حجز مبكّر.', max: 1 },
      buttonLabel: { type: 'text', label: 'نص الزر' },
      image1: { type: 'media', label: 'الصورة الأولى' },
      image2: { type: 'media', label: 'الصورة الثانية' },
    },
    blockSchemas: {},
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
        badge: 'انضمّ إليهم أكثر من ١٠٬٠٠٠ طالب',
        title: 'تعلّم اليوم [ما يغيّر غدك]',
        subtitle: 'كورسات عملية تتدرّج بك من أول خطوة حتى أول مشروع حقيقي، مع تدريب يومي وشهادة تثبت ما وصلت إليه.',
        buttonLabel: 'ابحث',
        quickLabel: 'الأكثر طلبًا:',
        image1: PHOTO.mentor,
        image2: PHOTO.student,
        image3: PHOTO.smile,
        cardTitle: 'تحليل البيانات',
        cardNote: 'الدرس ٢٠ من ٣٢',
        noticeTitle: 'شهادة جديدة',
        noticeText: 'سارة أتمّت الكورس اليوم',
        rating: 4.9,
        align: 'split',
      },
      blocks: [
        { type: 'quick', settings: { label: 'تحليل البيانات', href: '/courses?q=بيانات' } },
        { type: 'quick', settings: { label: 'بايثون', href: '/courses?q=بايثون' } },
        { type: 'quick', settings: { label: 'التصميم', href: '/courses?q=تصميم' } },
      ],
    },
    {
      widget: 'logos',
      settings: { title: 'يثق بنا متعلّمون من' },
      blocks: [
        { type: 'logo', settings: { name: 'وزارة التعليم' } },
        { type: 'logo', settings: { name: 'غرفة الصناعة' } },
        { type: 'logo', settings: { name: 'نقابة المهندسين' } },
      ],
    },
    {
      widget: 'feature-bento',
      settings: { eyebrow: 'لماذا نحن', title: 'كل ما تحتاجه لتصل', subtitle: 'ليس فيديوهات فقط: مسار كامل يتابعك يومًا بيوم.', courses: [] },
      blocks: [
        { type: 'tile', settings: { kind: 'courses', title: 'أكمل من حيث توقّفت', text: 'كل طالب يعرف مكانه والخطوة التالية، من أي جهاز.' } },
        { type: 'tile', settings: { kind: 'streak', title: 'تدريب يومي', text: 'سلسلة تكبر معك كل يوم' } },
        { type: 'tile', settings: { kind: 'number', value: '٤٫٩', title: 'من خمسة', text: 'متوسط تقييم الطلاب' } },
        { type: 'tile', settings: { kind: 'certificate', title: 'شهادة تستحقّ العرض', text: 'برمز تحقّق يمكن لأي جهة مراجعته.', image: PHOTO.student, caption: 'شهادة إتمام', code: 'CERT-7Q2K-91XD' } },
      ],
    },
    {
      widget: 'course-posters',
      settings: { eyebrow: 'الكورسات', title: 'ابدأ بما يناسبك', courses: [], buttonLabel: 'كل الكورسات', buttonHref: '/courses' },
      blocks: [],
    },
    {
      widget: 'course-spotlight',
      settings: { eyebrow: 'عرض مميّز', courses: [], buttonLabel: 'احجز', image1: PHOTO.mentor, image2: PHOTO.smile },
      blocks: [],
    },
    {
      widget: 'instructors',
      settings: { eyebrow: 'المدرّسون', title: 'تعلّم من أهل الخبرة', subtitle: 'خبرة عملية قبل أن تكون شرحًا.' },
      blocks: [
        { type: 'instructor', settings: { name: 'أحمد سالم', role: 'تحليل البيانات', image: PHOTO.mentor } },
        { type: 'instructor', settings: { name: 'ليلى حسن', role: 'التسويق الرقمي', image: PHOTO.smile } },
        { type: 'instructor', settings: { name: 'نور علي', role: 'التصميم', image: PHOTO.student } },
        { type: 'instructor', settings: { name: 'يوسف كمال', role: 'البرمجة', image: PHOTO.suit } },
      ],
    },
    {
      widget: 'stats',
      settings: {},
      blocks: [
        { type: 'stat', settings: { value: '+١٠ ألف', label: 'طالب' } },
        { type: 'stat', settings: { value: '+٥٠', label: 'كورسًا' } },
        { type: 'stat', settings: { value: '٤٫٩', label: 'متوسط التقييم' } },
        { type: 'stat', settings: { value: '٩٢٪', label: 'نسبة الإتمام' } },
      ],
    },
    {
      widget: 'steps',
      settings: { eyebrow: 'كيف نبدأ', title: 'ثلاث خطوات إلى هدفك' },
      blocks: [
        { type: 'step', settings: { title: 'اختر مسارك', text: 'تصفّح الكورسات وشاهد درسًا مجانيًّا قبل الاشتراك.' } },
        { type: 'step', settings: { title: 'تعلّم وطبّق', text: 'دروس قصيرة وتدريب يومي يعيد عليك ما أخطأت فيه.' } },
        { type: 'step', settings: { title: 'احصل على شهادتك', text: 'أتمّ الكورس واحصل على شهادة برمز تحقّق.' } },
      ],
    },
    {
      widget: 'testimonials',
      settings: { eyebrow: 'آراء الطلاب', title: 'نتائج يرويها أصحابها' },
      blocks: [
        { type: 'quote', settings: { text: 'أنهيت أول مشروع لي في الأسبوع الثالث، وما زلت أعود إلى ما تعلّمته كل يوم.', name: 'سارة محمود', role: 'محلّلة بيانات', image: PHOTO.student, featured: true } },
        { type: 'quote', settings: { text: 'التدريب اليومي ساعدني على تثبيت كل درس أولًا بأول.', name: 'عمر فتحي', role: 'مهندس', image: PHOTO.mentor } },
        { type: 'quote', settings: { text: 'الشرح منظّم والتطبيق حقيقي، وأعرف دائمًا الخطوة التالية.', name: 'منى خالد', role: 'مصمّمة', image: PHOTO.smile } },
        { type: 'quote', settings: { text: 'حصلت على الشهادة وأضفتها إلى ملفي المهني مباشرةً.', name: 'كريم نبيل', role: 'مسوّق', image: PHOTO.suit } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر ما يناسبك', subtitle: 'كل باقة تفتح الكورسات المذكورة فيها.', planIds: [], placement: 'center', width: 'auto' },
      blocks: [],
    },
    {
      widget: 'faq',
      settings: { title: 'قبل أن تبدأ', subtitle: 'لم تجد إجابتك؟ تواصل معنا.' },
      blocks: [
        { type: 'question', settings: { question: 'هل أحصل على شهادة؟', answer: 'نعم، عند إتمام دروس الكورس الذي يقدّم شهادة، برمز يمكن التحقّق منه.' } },
        { type: 'question', settings: { question: 'كيف أدفع؟', answer: 'تظهر طرق الدفع المتاحة في صفحة إتمام الشراء.' } },
        { type: 'question', settings: { question: 'هل يمكنني المتابعة من الهاتف؟', answer: 'نعم، ويُحفظ تقدّمك في حسابك.' } },
      ],
    },
    {
      widget: 'cta',
      settings: { title: 'خطوتك الأولى تبدأ الآن', subtitle: 'انضمّ إلى آلاف الطلاب، وابدأ بدرس مجاني.', buttonLabel: 'أنشئ حسابك', buttonHref: '/account/login', tone: 'ink' },
      blocks: [],
    },
  ],
};

export const ATHAR_CATALOG = {
  ...ADWAA_CATALOG,
  key: 'athar',
  name: 'أثر',
  description: 'قالب ناصع ومضيء: صور الناس في كبسولات مائلة، ولوحة مزايا من المنتج نفسه، وبحث بارز في الواجهة.',

  layoutKey: 'athar',
  layoutVersion: 'v1',

  designTokens: {
    colors: { primary: '#0a9d8f', onPrimary: '#ffffff', bg: '#ffffff', surface: '#f4f8f9', ink: '#0b1f2a', muted: '#62757d', line: '#e3ecee' },
    fonts: { body: 'alexandria', heading: 'alexandria' },
    radii: { sm: '14px', md: '24px', lg: '36px' },
    spacing: { section: '80px', gutter: '32px' },
    shadows: { card: '0 1px 2px rgb(11 31 42 / 5%), 0 6px 18px rgb(11 31 42 / 6%)' },
  },

  widgetCatalog,

  pages: ADWAA_CATALOG.pages.map((page) => {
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
