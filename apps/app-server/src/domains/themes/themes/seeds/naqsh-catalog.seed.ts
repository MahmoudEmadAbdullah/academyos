import { ACCOUNT_PAGE_KEY, HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';

const PHOTO = { hero: 'asset://adwaa-3.jpg', smile: 'asset://adwaa-5.jpg', student: 'asset://adwaa-9.jpg', mentor: 'asset://adwaa-4.jpg', suit: 'asset://adwaa-1.jpg' };

const BAND = {
  type: 'select',
  label: 'الدرجة',
  options: ['default', 'surface', 'accent'],
  optionLabels: { default: 'السطح', surface: 'الطبقة الأولى', accent: 'الطبقة الثانية' },
  default: 'default',
};

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: 'ضع [كلمة] بين قوسين مربّعين لتظهر محفورة في الصفحة' },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'نص زر البحث' },
    quickLabel: { type: 'text', label: 'عنوان الروابط السريعة' },
    image: { type: 'media', label: 'الصورة داخل الفتحة' },
    cardTitle: { type: 'text', label: 'اللوحة الكبيرة: العنوان' },
    cardNote: { type: 'text', label: 'اللوحة الكبيرة: السطر الثاني' },
    cardProgress: { type: 'number', label: 'اللوحة الكبيرة: موضع الكرة', help: 'من ٠ إلى ١٠٠', min: 0, max: 100, default: 68 },
    rating: { type: 'number', label: 'التقييم المعروض', help: 'اتركه فارغًا لإخفائه', min: 0, max: 5 },
    ratingLabel: { type: 'text', label: 'تعليق التقييم' },
    liveTag: { type: 'text', label: 'اللوحة الصغيرة: الشارة' },
    liveTitle: { type: 'text', label: 'اللوحة الصغيرة: العنوان' },
    liveNote: { type: 'text', label: 'اللوحة الصغيرة: السطر الثاني' },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['split', 'center'],
      optionLabels: { split: 'الفتحة والبحث', center: 'رأس صفحة' },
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
    key: 'course-posters',
    name: 'شبكة الكورسات',
    icon: 'graduation-cap',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      courses: { type: 'courses', label: 'الكورسات', help: 'اتركها فارغة لتظهر أحدث الكورسات.', max: 24 },
      category: { type: 'course-category', label: 'من تصنيف', help: 'اختياري — عند ترك الكورسات فارغة تظهر أحدث كورسات هذا التصنيف (والمرحلة تشمل صفوفها).' },
      chipSource: {
        type: 'select',
        label: 'مصدر شرائح التصنيفات',
        options: ['categories', 'manual'],
        optionLabels: { categories: 'تصنيفات المنصّة (من «الكورسات ← التصنيفات»)', manual: 'شرائح يدوية' },
        default: 'categories',
        help: 'عند عدم وجود تصنيفات في المنصّة تظهر الشرائح اليدوية.',
      },
      categories: { type: 'categories', label: 'التصنيفات في الشرائح', max: 8, help: 'اتركها فارغة لتظهر كل التصنيفات الرئيسية.' },
      buttonLabel: { type: 'text', label: 'نص الزر' },
      buttonHref: { type: 'url', label: 'رابط الزر' },
      background: BAND,
    },
    blockSchemas: {
      chip: {
        name: 'تصنيف',
        settingsSchema: {
          label: { type: 'text', label: 'الاسم', required: true },
          href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=بيانات' },
        },
      },
    },
  },
  {
    key: 'carved-path',
    name: 'الطريق',
    icon: 'list-numbers',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      background: BAND,
    },
    blockSchemas: {
      stop: {
        name: 'محطّة',
        settingsSchema: {
          title: { type: 'text', label: 'العنوان', required: true },
          text: { type: 'textarea', label: 'الوصف' },
        },
      },
    },
  },
  {
    key: 'depth-features',
    name: 'المزايا في الفتحة',
    icon: 'layout-grid',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان' },
      background: BAND,
    },
    blockSchemas: {
      depth: {
        name: 'ميزة',
        settingsSchema: {
          kind: {
            type: 'select',
            label: 'الواجهة المصغّرة',
            options: ['lesson', 'streak', 'exam', 'certificate'],
            optionLabels: { lesson: 'درس', streak: 'سلسلة التدريب', exam: 'سؤال امتحان', certificate: 'شهادة' },
            default: 'lesson',
          },
          title: { type: 'text', label: 'العنوان', required: true },
          text: { type: 'textarea', label: 'الوصف' },
          uiTitle: { type: 'text', label: 'الواجهة: العنوان' },
          uiNote: { type: 'text', label: 'الواجهة: سطر توضيحي' },
          uiValue: { type: 'text', label: 'الواجهة: قيمة' },
          option1: { type: 'text', label: 'السؤال: الاختيار الأول' },
          option2: { type: 'text', label: 'السؤال: الاختيار الصحيح' },
          option3: { type: 'text', label: 'السؤال: الاختيار الثالث' },
        },
      },
    },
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
      image: { type: 'media', label: 'الصورة' },
      background: BAND,
    },
    blockSchemas: {},
  },
];

const withSearch = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T => ({
  ...widget,
  settingsSchema: { ...widget.settingsSchema, showSearch: { type: 'boolean', label: 'إظهار خانة البحث', default: true } },
});

const withBand = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T =>
  widget.settingsSchema.background ? { ...widget, settingsSchema: { ...widget.settingsSchema, background: BAND } } : widget;

const widgetCatalog = [
  ...ADWAA_CATALOG.widgetCatalog.map((widget) => {
    if (widget.key === 'hero') return HERO;
    if (widget.key === 'site-header') return withSearch(widget as never);
    return withBand(widget as never);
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
        badge: 'أكثر من ٤٠ كورسًا عمليًّا',
        title: 'تعلَّم ما [يبقى معك]',
        subtitle: 'دروس قصيرة يقدّمها مختصّون، وتدريب يومي يثبّت ما تعلّمته، وشهادة تثبت ما وصلت إليه.',
        buttonLabel: 'ابحث',
        quickLabel: 'الأكثر بحثًا:',
        image: PHOTO.hero,
        cardTitle: 'درس اليوم: تنظيف الجداول',
        cardNote: 'أكملتَ ٦٨٪ من المسار',
        cardProgress: 68,
        rating: 4.9,
        ratingLabel: 'تقييم الطلاب',
        liveTag: 'مباشر',
        liveTitle: 'حصة الليلة',
        liveNote: '٨:٠٠ م',
        align: 'split',
      },
      blocks: [
        { type: 'quick', settings: { label: 'إكسل', href: '/courses?q=إكسل' } },
        { type: 'quick', settings: { label: 'بايثون', href: '/courses?q=بايثون' } },
        { type: 'quick', settings: { label: 'التصميم', href: '/courses?q=تصميم' } },
        { type: 'quick', settings: { label: 'الإنجليزية', href: '/courses?q=الإنجليزية' } },
      ],
    },
    {
      widget: 'logos',
      settings: { title: 'يثق بنا متعلّمون من' },
      blocks: [
        { type: 'logo', settings: { name: 'نماء' } },
        { type: 'logo', settings: { name: 'أفق' } },
        { type: 'logo', settings: { name: 'ركيزة' } },
        { type: 'logo', settings: { name: 'مسار' } },
        { type: 'logo', settings: { name: 'بصيرة' } },
        { type: 'logo', settings: { name: 'سند' } },
      ],
    },
    {
      widget: 'course-posters',
      settings: { eyebrow: 'الكورسات', title: 'اختر من أين تبدأ', courses: [], buttonLabel: 'كل الكورسات', buttonHref: '/courses' },
      blocks: [
        { type: 'chip', settings: { label: 'برمجة', href: '/courses?q=برمجة' } },
        { type: 'chip', settings: { label: 'بيانات', href: '/courses?q=بيانات' } },
        { type: 'chip', settings: { label: 'تصميم', href: '/courses?q=تصميم' } },
        { type: 'chip', settings: { label: 'أعمال', href: '/courses?q=أعمال' } },
        { type: 'chip', settings: { label: 'لغات', href: '/courses?q=لغات' } },
      ],
    },
    {
      widget: 'carved-path',
      settings: { eyebrow: 'الطريق', title: 'أربع خطوات تنقش المهارة', subtitle: 'الكرة تتحرّك معك: تقدّمك في أي صفحة يظهر بالشكل نفسه.', background: 'surface' },
      blocks: [
        { type: 'stop', settings: { title: 'اكتب ما تبحث عنه', text: 'أو تصفّح الكورسات حسب المجال.' } },
        { type: 'stop', settings: { title: 'تعلّم بالترتيب', text: 'دروس قصيرة تكمل من حيث توقّفت.' } },
        { type: 'stop', settings: { title: 'درّب نفسك كل يوم', text: 'أسئلة قصيرة تراجع ما نسيته.' } },
        { type: 'stop', settings: { title: 'احصل على شهادتك', text: 'برمز يمكن التحقّق منه.' } },
      ],
    },
    {
      widget: 'depth-features',
      settings: { eyebrow: 'داخل المنصّة', title: 'كل ما تحتاجه للاستمرار', background: 'surface' },
      blocks: [
        { type: 'depth', settings: { kind: 'lesson', title: 'دروس تكمل من حيث توقّفت', text: 'مشغّل يتذكّر موضعك على كل جهاز، وعلامة مائية تحمي المحتوى.', uiTitle: 'تنظيف الجداول', uiNote: 'الدرس ٤ من ١٢', uiValue: '٨:٤٠' } },
        { type: 'depth', settings: { kind: 'streak', title: 'تدريب يومي من بنك الأسئلة', text: 'ثماني أسئلة، والنظام يعيد عليك ما أخطأت فيه في وقته.', uiTitle: 'سلسلتك هذا الأسبوع', uiValue: '٥ أيام' } },
        { type: 'depth', settings: { kind: 'exam', title: 'امتحانات بنتيجة فورية', text: 'الوقت من السيرفر، والتصحيح تلقائي، والنتيجة تُعلن كما يقرّر المدرّس.', uiTitle: 'أي عبارة تجمع الصفوف؟', option1: 'WHERE', option2: 'GROUP BY', option3: 'ORDER BY' } },
        { type: 'depth', settings: { kind: 'certificate', title: 'شهادة يمكن التحقّق منها', text: 'رمز فريد لكل شهادة، وملف إنجاز تشاركه مع من تريد.', uiTitle: 'سارة محمود', uiNote: 'شهادة إتمام', uiValue: 'MDA-4F2K-9X' } },
      ],
    },
    {
      widget: 'course-spotlight',
      settings: { eyebrow: 'الحجز المبكّر', courses: [], buttonLabel: 'احجز مقعدك', image: PHOTO.smile, background: 'surface' },
      blocks: [],
    },
    {
      widget: 'instructors',
      settings: { eyebrow: 'المدرّسون', title: 'يعلّمك من يمارس المهنة', background: 'surface' },
      blocks: [
        { type: 'instructor', settings: { name: 'هدى سامي', role: 'تحليل البيانات', image: PHOTO.student } },
        { type: 'instructor', settings: { name: 'خالد عمر', role: 'هندسة البرمجيات', image: PHOTO.mentor } },
        { type: 'instructor', settings: { name: 'نور حسن', role: 'تصميم المنتجات', image: PHOTO.smile } },
        { type: 'instructor', settings: { name: 'سامي فؤاد', role: 'إدارة المشروعات', image: PHOTO.suit } },
      ],
    },
    {
      widget: 'stats',
      settings: { background: 'accent' },
      blocks: [
        { type: 'stat', settings: { value: '١٢٠٠٠', label: 'متعلّم نشِط' } },
        { type: 'stat', settings: { value: '٤٠', label: 'كورسًا عمليًّا' } },
        { type: 'stat', settings: { value: '٩٦٪', label: 'أكملوا مسارهم' } },
        { type: 'stat', settings: { value: '٤٫٩', label: 'متوسط التقييم' } },
      ],
    },
    {
      widget: 'testimonials',
      settings: { eyebrow: 'آراء الطلاب', title: 'قالوا عن تجربتهم', background: 'accent' },
      blocks: [
        { type: 'quote', settings: { text: 'بدأت لا أعرف إكسل جيدًا، وبعد ثلاثة أشهر أصبحت أقدّم تقارير قسمي كله.', name: 'سارة محمود', role: 'محلّلة بيانات', image: PHOTO.student } },
        { type: 'quote', settings: { text: 'التدريب اليومي هو ما جعلني أستمر. عشر دقائق كل صباح فقط.', name: 'يوسف علي', role: 'طالب هندسة', image: PHOTO.mentor } },
        { type: 'quote', settings: { text: 'الشرح عملي ومباشر، وكل درس ينتهي بشيء أطبّقه في عملي.', name: 'منى خالد', role: 'مصمّمة', image: PHOTO.smile } },
        { type: 'quote', settings: { text: 'أكملت المسار وأنا أعمل بدوام كامل، والمنصّة تتذكّر أين توقّفت.', name: 'أحمد طارق', role: 'مدير مشروعات', image: PHOTO.suit } },
        { type: 'quote', settings: { text: 'الشهادة تُفتح برابط يتحقّق منه أي صاحب عمل.', name: 'ليلى سعيد', role: 'مسوّقة', image: 'asset://adwaa-7.jpg' } },
        { type: 'quote', settings: { text: 'الإجابة عن أسئلتي تصل قبل الحصة التالية دائمًا.', name: 'كريم نبيل', role: 'مطوّر', image: 'asset://adwaa-10.jpg' } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر ما يناسبك', planIds: [], placement: 'center', width: 'wide', background: 'accent' },
      blocks: [],
    },
    {
      widget: 'faq',
      settings: { title: 'قبل أن تبدأ', subtitle: 'لم تجد إجابتك؟ تواصل معنا.', background: 'accent' },
      blocks: [
        { type: 'question', settings: { question: 'هل أحصل على شهادة؟', answer: 'نعم، عند إتمام دروس الكورس الذي يقدّم شهادة، برمز يمكن التحقّق منه.' } },
        { type: 'question', settings: { question: 'كيف أدفع؟', answer: 'تظهر طرق الدفع المتاحة في صفحة إتمام الشراء.' } },
        { type: 'question', settings: { question: 'هل يمكنني المتابعة من الهاتف؟', answer: 'نعم، ويُحفظ تقدّمك في حسابك.' } },
      ],
    },
    {
      widget: 'blog-posts',
      settings: { eyebrow: 'المدوّنة', title: 'أحدث المقالات', limit: 3, layout: 'grid', buttonLabel: 'كل المقالات', buttonHref: '/blog', background: 'accent' },
      blocks: [],
    },
    {
      widget: 'cta',
      settings: { title: 'خطوتك الأولى تبدأ الآن', subtitle: 'أنشئ حسابك في دقيقة، وابدأ أول درس اليوم.', buttonLabel: 'ابدأ مجانًا', buttonHref: '/account/login' },
      blocks: [],
    },
  ],
};

export const NAQSH_CATALOG = {
  ...ADWAA_CATALOG,
  key: 'naqsh',
  name: 'نقش',
  description: 'قالب فاتح محفور في الصفحة: فتحات متدرّجة بلون منصّتك، وعنوان منقوش، وتقدّم الطالب كرة تسير في مجرى.',

  layoutKey: 'naqsh',
  layoutVersion: 'v1',

  designTokens: {
    colors: { primary: '#e8552d', onPrimary: '#ffffff', bg: '#fcfcfe', surface: '#fbf8f7', ink: '#28150f', muted: '#766660', line: '#ece6e3' },
    fonts: { body: 'readex', heading: 'el-messiri' },
    radii: { sm: '12px', md: '22px', lg: '36px' },
    spacing: { section: '84px', gutter: '32px' },
    shadows: { card: '0 0 0 1px rgb(40 20 40 / 5%), 0 10px 22px -10px rgb(40 20 40 / 24%)' },
  },

  widgetCatalog,

  pages: ADWAA_CATALOG.pages.map((page) => {
    if (page.key === HOME_PAGE_KEY) return HOME;
    if (page.key === ACCOUNT_PAGE_KEY) {
      return {
        ...page,
        sections: page.sections.map((section) => ({
          ...section,
          settings: { ...section.settings, variant: 'split', title: 'أهلًا [بعودتك]', subtitle: 'أدخل بريدك، وسنرسل إليك رمز الدخول.', image: PHOTO.smile },
        })),
      };
    }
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
