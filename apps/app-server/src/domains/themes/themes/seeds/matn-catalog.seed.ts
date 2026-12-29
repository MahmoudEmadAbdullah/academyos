import { ACCOUNT_PAGE_KEY, HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';

const PHOTO = { main: 'asset://adwaa-3.jpg', back: 'asset://adwaa-2.jpg', side: 'asset://adwaa-5.jpg', student: 'asset://adwaa-9.jpg', smile: 'asset://adwaa-4.jpg', suit: 'asset://adwaa-1.jpg', data: 'asset://adwaa-10.jpg', gray: 'asset://adwaa-8.jpg' };

const MARK_HELP = 'ضع [كلمة] بين قوسين لتظهر بلون المنصّة، و[^١] لرقم حاشية مرفوع';

const BAND = {
  type: 'select',
  label: 'الخلفية',
  options: ['default', 'tint'],
  optionLabels: { default: 'الورق', tint: 'ورق أغمق' },
  default: 'default',
};

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: MARK_HELP },
    tagline: { type: 'text', label: 'السطر الأصغر تحت العنوان', help: MARK_HELP },
    subtitle: { type: 'textarea', label: 'النص التعريفي', help: MARK_HELP },
    buttonLabel: { type: 'text', label: 'الزر الأساسي' },
    buttonHref: { type: 'url', label: 'رابط الزر الأساسي' },
    secondLabel: { type: 'text', label: 'الزر الثانوي' },
    secondHref: { type: 'url', label: 'رابط الزر الثانوي' },
    proofValue: { type: 'text', label: 'الرقم بجنب الوجوه', help: 'اتركه فارغًا لإخفاء السطر' },
    proofText: { type: 'text', label: 'وصف الرقم' },
    image: { type: 'media', label: 'الغلاف الكبير', help: 'صورة طولية — اتركها فارغة ليأخذ العنوان العرض كله' },
    imageBack: { type: 'media', label: 'الغلاف الخلفي الأول' },
    imageSide: { type: 'media', label: 'الغلاف الخلفي الثاني' },
    plateTag: { type: 'text', label: 'الغلاف: الشارة' },
    plateTitle: { type: 'text', label: 'الغلاف: العنوان' },
    plateNote: { type: 'text', label: 'الغلاف: السطر الصغير' },
    lessonTag: { type: 'text', label: 'بطاقة الدرس: السطر العلوي' },
    lessonTitle: { type: 'text', label: 'بطاقة الدرس: العنوان', help: 'اتركه فارغًا لإخفاء البطاقة' },
    lessonProgress: { type: 'number', label: 'بطاقة الدرس: موضع الشريط', help: 'من ٠ إلى ١٠٠', min: 0, max: 100, default: 22 },
    quote: { type: 'text', label: 'الحاشية المعلّقة: النصّ', help: 'اتركه فارغًا لإخفائها' },
    quoteBy: { type: 'text', label: 'الحاشية المعلّقة: القائل' },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['split', 'center'],
      optionLabels: { split: 'العنوان ورفّ الأغلفة', center: 'رأس صفحة' },
      default: 'split',
    },
  },
  blockSchemas: {
    note: {
      name: 'حاشية',
      settingsSchema: { text: { type: 'textarea', label: 'النصّ', required: true, help: 'تُرقّم بالترتيب — أول حاشيتين فقط' } },
    },
    way: {
      name: 'طريقة تعلّم',
      settingsSchema: {
        title: { type: 'text', label: 'العنوان', required: true, help: 'أول ثلاث فقط' },
        text: { type: 'text', label: 'الوصف' },
        href: { type: 'url', label: 'الرابط' },
      },
    },
    face: {
      name: 'وجه متعلّم',
      settingsSchema: { image: { type: 'media', label: 'الصورة', required: true, help: 'أول أربعة فقط' } },
    },
  },
};

const NEW_WIDGETS = [
  {
    key: 'course-index',
    name: 'الدورات الأكثر طلبًا',
    icon: 'graduation-cap',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان', help: MARK_HELP },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      courses: { type: 'courses', label: 'الدورات بالترتيب', help: 'الأولى بطاقة كبيرة. اتركها فارغة لتظهر أحدث الدورات.', max: 7 },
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
      leadKicker: { type: 'text', label: 'السطر فوق البطاقة الكبيرة' },
      buttonLabel: { type: 'text', label: 'نص الرابط' },
      buttonHref: { type: 'url', label: 'الرابط' },
      background: BAND,
    },
    blockSchemas: {
      chip: {
        name: 'تصنيف',
        settingsSchema: {
          label: { type: 'text', label: 'الاسم', required: true },
          href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=الإدارة' },
        },
      },
    },
  },
  {
    key: 'matn-notes',
    name: 'المتن والحاشية',
    icon: 'quotes',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      quote: { type: 'textarea', label: 'الرأي الكبير', help: MARK_HELP },
      name: { type: 'text', label: 'صاحب الرأي' },
      role: { type: 'text', label: 'صفته' },
      image: { type: 'media', label: 'صورته' },
    },
    blockSchemas: {
      note: {
        name: 'حاشية',
        settingsSchema: {
          text: { type: 'textarea', label: 'النصّ', required: true, help: 'تُرقّم بالترتيب — نفس أرقام [^١] في الرأي' },
          name: { type: 'text', label: 'القائل' },
        },
      },
      stat: {
        name: 'رقم',
        settingsSchema: {
          value: { type: 'text', label: 'الرقم', required: true, help: 'أول أربعة فقط' },
          label: { type: 'text', label: 'الوصف' },
        },
      },
    },
  },
];

type Widget = { key: string; settingsSchema: Record<string, unknown>; blockSchemas?: Record<string, { name: string; settingsSchema: Record<string, unknown> }> };

const withSearch = (widget: Widget): Widget => ({
  ...widget,
  settingsSchema: { ...widget.settingsSchema, showSearch: { type: 'boolean', label: 'إظهار خانة البحث', default: true } },
});

const withBand = (widget: Widget): Widget =>
  widget.settingsSchema.background ? { ...widget, settingsSchema: { ...widget.settingsSchema, background: BAND } } : widget;

const withField = (widget: Widget): Widget => {
  const instructor = widget.blockSchemas!.instructor;
  return {
    ...withBand(widget),
    blockSchemas: {
      ...widget.blockSchemas,
      instructor: { ...instructor, settingsSchema: { ...instructor.settingsSchema, field: { type: 'text', label: 'المجال تحت الصورة' } } },
    },
  };
};

const withPlayer = (widget: Widget): Widget => ({
  ...withBand(widget),
  settingsSchema: {
    ...withBand(widget).settingsSchema,
    image: { type: 'media', label: 'صورة المشغّل', help: 'اتركها فارغة لتأخذ الخطوات العرض كله' },
    cardTag: { type: 'text', label: 'بطاقة الدرس: السطر العلوي' },
    cardTitle: { type: 'text', label: 'بطاقة الدرس: العنوان' },
    cardNote: { type: 'text', label: 'بطاقة الدرس: حاشية' },
  },
});

const withQuote = (widget: Widget): Widget => ({
  ...widget,
  settingsSchema: {
    ...widget.settingsSchema,
    imageSide: { type: 'media', label: 'اللوحة: الصورة الثانية' },
    quote: { type: 'textarea', label: 'اللوحة: الاقتباس', help: MARK_HELP },
    quoteBy: { type: 'text', label: 'اللوحة: القائل' },
    quoteRole: { type: 'text', label: 'اللوحة: صفته' },
  },
});

const widgetCatalog = [
  ...ADWAA_CATALOG.widgetCatalog.map((widget) => {
    const w = widget as unknown as Widget;
    if (w.key === 'hero') return HERO;
    if (w.key === 'site-header') return withSearch(w);
    if (w.key === 'instructors') return withField(w);
    if (w.key === 'steps') return withPlayer(w);
    if (w.key === 'auth-form') return withQuote(w);
    return withBand(w);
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
        badge: 'أكاديمية للمهارات المهنية',
        title: 'تعلّم [الإدارة]',
        tagline: 'ممّن يمارسها كل يوم[^١]',
        subtitle: 'دورات قصيرة بجدول واضح، وتطبيق على مشروعك أنت، وشهادة يمكن التحقّق منها[^٢].',
        buttonLabel: 'تصفّح الدورات',
        buttonHref: '/courses',
        secondLabel: 'ابدأ بدرس مجاني',
        secondHref: '/courses',
        proofValue: '+١٢ ألف',
        proofText: 'متعلّم أكمل دورة هذا العام',
        image: PHOTO.main,
        imageBack: PHOTO.back,
        imageSide: PHOTO.side,
        plateTag: 'الإدارة',
        plateTitle: 'إدارة المنتجات من الفكرة إلى الإطلاق',
        plateNote: 'منى سالم، ٨ أسابيع',
        lessonTag: 'تتعلّم الآن، الدرس ٧ من ٣٢',
        lessonTitle: 'ترتيب الأولويات بمعيار واحد',
        lessonProgress: 22,
        quote: '«صار لفريقي لغة واحدة في ترتيب الأولويات.»',
        quoteBy: 'ملك أشرف، مديرة منتج',
        align: 'split',
      },
      blocks: [
        { type: 'note', settings: { text: 'كل مدرّس هنا يعمل في مجاله منذ عشر سنوات على الأقل، ويدرّس من حالات حقيقية.' } },
        { type: 'note', settings: { text: 'لكل شهادة رمز فريد، يفتحه أي صاحب عمل برابط.' } },
        { type: 'way', settings: { title: 'دورات كاملة', text: 'برامج بجدول يقود إلى نتيجة', href: '/courses' } },
        { type: 'way', settings: { title: 'ورش يوم واحد', text: 'تطبيق مكثّف لمهارة واحدة', href: '/courses' } },
        { type: 'way', settings: { title: 'دروس مجانية', text: 'جرّب قبل أن تقرّر', href: '/courses' } },
        { type: 'face', settings: { image: PHOTO.student } },
        { type: 'face', settings: { image: PHOTO.smile } },
        { type: 'face', settings: { image: PHOTO.side } },
        { type: 'face', settings: { image: PHOTO.suit } },
      ],
    },
    {
      widget: 'course-index',
      settings: { eyebrow: 'الأكثر طلبًا', title: 'الدورات الأكثر طلبًا', subtitle: 'الترتيب من اختيار المدرّس.', courses: [], leadKicker: 'الأكثر طلبًا هذا الأسبوع', buttonLabel: 'الفهرس الكامل', buttonHref: '/courses' },
      blocks: [],
    },
    {
      widget: 'instructors',
      settings: { eyebrow: 'أهل الخبرة', title: 'يدرّسك من يمارس المهنة', subtitle: 'كل مدرّس هنا يعمل في مجاله، ويدرّس من حالات مرّ بها بنفسه.', buttonLabel: 'كل الدورات', buttonHref: '/courses' },
      blocks: [
        { type: 'instructor', settings: { name: 'منى سالم', role: 'مديرة منتج سابقة', field: 'إدارة المنتجات', courses: 3, image: PHOTO.main } },
        { type: 'instructor', settings: { name: 'أحمد فؤاد', role: 'مستشار تفاوض للشركات', field: 'التفاوض', courses: 2, image: PHOTO.back } },
        { type: 'instructor', settings: { name: 'كريم حسن', role: 'رئيس فريق بيانات', field: 'تحليل البيانات', courses: 2, image: PHOTO.data } },
        { type: 'instructor', settings: { name: 'هالة سمير', role: 'كاتبة ومحرّرة', field: 'الكتابة', courses: 1, image: PHOTO.side } },
      ],
    },
    {
      widget: 'matn-notes',
      settings: {
        eyebrow: 'آراء الطلاب',
        quote: '«دخلت الدورة وأنا أدير فريقًا لأول مرّة[^١]. بعد ستة أسابيع صار عندي طريقة واحدة أرتّب بها الأولويات، وأعرف متى أقول لا[^٢].»',
        name: 'ملك أشرف',
        role: 'مديرة منتج',
        image: PHOTO.student,
      },
      blocks: [
        { type: 'note', settings: { text: '«أوّل ما تعلّمته كان كيف أكتب هدف الربع في سطرين.»', name: 'عمر طارق، قائد فريق هندسي' } },
        { type: 'note', settings: { text: '«التطبيق كان على مشروعي الحقيقي، لا على مثال مصنوع.»', name: 'هالة سمير، مؤسِّسة' } },
        { type: 'note', settings: { text: '«الشهادة فتحت لي مقابلة كنت أنتظرها منذ عام.»', name: 'كريم حسن، محلّل بيانات' } },
        { type: 'stat', settings: { value: '+١٢ ألف', label: 'متعلّم أكمل دورة' } },
        { type: 'stat', settings: { value: '٤٠', label: 'دورة وورشة' } },
        { type: 'stat', settings: { value: '٩٦٪', label: 'أنهوا ما بدأوه' } },
        { type: 'stat', settings: { value: '٤٫٩', label: 'متوسط التقييم' } },
      ],
    },
    {
      widget: 'steps',
      settings: {
        eyebrow: 'الطريقة',
        title: 'كل دورة تسير بالترتيب نفسه',
        background: 'tint',
        image: PHOTO.suit,
        cardTag: 'الوحدة الثانية، الدرس ٧',
        cardTitle: 'ترتيب الأولويات بمعيار واحد',
        cardNote: 'تمرين الوحدة: رتّب ثلاث أفكار من منتجك.',
      },
      blocks: [
        { type: 'step', settings: { title: 'اختر دورتك', text: 'من الفهرس أو بالبحث، وجرّب الدرس الأول مجانًا.' } },
        { type: 'step', settings: { title: 'تعلّم بالجدول', text: 'دروس قصيرة تكمل من حيث توقّفت على أي جهاز.' } },
        { type: 'step', settings: { title: 'طبّق على عملك', text: 'تمرين في آخر كل وحدة، على مشروعك أنت.' } },
        { type: 'step', settings: { title: 'احصل على شهادتك', text: 'برمز يتحقّق منه أي صاحب عمل.' } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر ما يناسبك', subtitle: 'كل باقة مرتبطة بدورات المدرّس الحقيقية.', planIds: [], placement: 'center', width: 'wide', background: 'default' },
      blocks: [],
    },
    {
      widget: 'faq',
      settings: { title: 'قبل أن تبدأ', subtitle: 'لم تجد إجابتك؟ تواصل معنا.', background: 'default' },
      blocks: [
        { type: 'question', settings: { question: 'هل الدروس مسجّلة أم مباشرة؟', answer: 'الدروس مسجّلة وتكمل من حيث توقّفت، وبعض الدورات فيها جلسات مباشرة بموعد يظهر في «جدولي».' } },
        { type: 'question', settings: { question: 'هل أحصل على شهادة؟', answer: 'نعم، عند إتمام دروس الدورة التي تقدّم شهادة، برمز يمكن لأي جهة التحقّق منه.' } },
        { type: 'question', settings: { question: 'كيف أدفع؟', answer: 'تظهر طرق الدفع المتاحة في صفحة إتمام الاشتراك.' } },
        { type: 'question', settings: { question: 'هل يمكنني المتابعة من الهاتف؟', answer: 'نعم، ويُحفظ تقدّمك في حسابك على كل الأجهزة.' } },
      ],
    },
    {
      widget: 'cta',
      settings: { title: 'الدرس الأول [مجاني]، في كل دورة', subtitle: 'أنشئ حسابك ببريدك الإلكتروني، وابدأ الآن من حيث تريد.', buttonLabel: 'أنشئ حسابك', buttonHref: '/account/login' },
      blocks: [
        { type: 'point', settings: { title: 'لا نطلب بطاقة دفع لبدء الدرس المجاني.' } },
        { type: 'point', settings: { title: 'تقدّمك يبقى محفوظًا إن قرّرت الاشتراك لاحقًا.' } },
      ],
    },
  ],
};

export const MATN_CATALOG = {
  ...ADWAA_CATALOG,
  key: 'matn',
  name: 'متن',
  description: 'قالب للأكاديميات المهنية على هيئة كتاب مطبوع بعناية: أغلفة في إطارات، وحواشٍ مرقّمة، وأرقام مفرّغة، وشريط قراءة يتابع تقدّم الطالب.',

  layoutKey: 'matn',
  layoutVersion: 'v1',

  designTokens: {
    colors: { primary: '#5fae6e', onPrimary: '#0f1433', bg: '#f6f6f3', surface: '#ffffff', ink: '#0f1433', muted: '#696c7e', line: '#e2e2dc' },
    fonts: { body: 'plex-arabic', heading: 'noto-naskh' },
    radii: { sm: '10px', md: '16px', lg: '22px' },
    spacing: { section: '76px', gutter: '32px' },
    shadows: { card: '0 1px 0 rgb(20 20 40 / 4%), 0 22px 40px -30px rgb(20 20 40 / 50%)' },
  },

  widgetCatalog,

  pages: ADWAA_CATALOG.pages.map((page) => {
    if (page.key === HOME_PAGE_KEY) return HOME;
    if (page.key === ACCOUNT_PAGE_KEY) {
      return {
        ...page,
        sections: page.sections.map((section) => ({
          ...section,
          settings: {
            ...section.settings,
            variant: 'split',
            title: 'أهلًا [بعودتك]',
            subtitle: 'أدخل بريدك الإلكتروني وسنرسل إليك رمزًا للدخول، دون كلمة مرور.',
            image: PHOTO.student,
            imageSide: PHOTO.main,
            quote: '«بعد ستة أسابيع صار عندي طريقة واحدة أرتّب بها الأولويات.»',
            quoteBy: 'ملك أشرف',
            quoteRole: 'مديرة منتج',
          },
        })),
      };
    }
    if (page.key !== HEADER_GROUP_KEY) return page;
    return {
      ...page,
      sections: [
        { widget: 'announcement-bar', settings: { text: 'الدرس الأول مجاني في كل دورة', href: '/courses', dismissible: true, marquee: false }, blocks: [] },
        ...page.sections.map((section) => ({ ...section, settings: { ...section.settings, showSearch: true } })),
      ],
    };
  }),
};
