import { ACCOUNT_PAGE_KEY, HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ADWAA_CATALOG } from './adwaa-catalog.seed';

const PHOTO = { hero: 'asset://adwaa-3.jpg', student: 'asset://adwaa-9.jpg', mentor: 'asset://adwaa-1.jpg', smile: 'asset://adwaa-5.jpg', suit: 'asset://adwaa-10.jpg', seven: 'asset://adwaa-7.jpg', four: 'asset://adwaa-4.jpg' };

const MARK_HELP = 'ضع [كلمة] بين قوسين مربّعين لتظهر على ملصق مائل';

const BAND = {
  type: 'select',
  label: 'الخلفية',
  options: ['default', 'tint'],
  optionLabels: { default: 'السطح', tint: 'تونة بلون المنصّة' },
  default: 'default',
};

const STAGE_HELP = 'اسم المرحلة كما يظهر في التبويب، مثل: الثانوية — الصفوف بنفس الاسم تظهر معًا';

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'سطر فوق العنوان' },
    title: { type: 'text', label: 'العنوان', required: true, help: MARK_HELP },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'الزر الأساسي' },
    buttonHref: { type: 'url', label: 'رابط الزر الأساسي' },
    secondLabel: { type: 'text', label: 'الزر الثانوي' },
    secondHref: { type: 'url', label: 'رابط الزر الثانوي' },
    pickerLabel: { type: 'text', label: 'عنوان اختيار الصفّ' },
    gradeSource: {
      type: 'select',
      label: 'مصدر الصفوف',
      options: ['categories', 'manual'],
      optionLabels: { categories: 'مراحل المنصّة وصفوفها', manual: 'صفوف يدوية' },
      default: 'categories',
      help: 'عند عدم وجود مراحل في المنصّة تظهر الصفوف اليدوية.',
    },
    grades: { type: 'categories', label: 'المراحل في اختيار الصفّ', max: 4, help: 'اتركها فارغة لتظهر كل المراحل.' },
    openStage: {
      type: 'course-category',
      label: 'المرحلة المفتوحة أولًا',
      help: 'اختيار صف يفتح مرحلته.',
        emptyLabel: 'أول مرحلة بترتيب العرض',
      showWhen: { field: 'gradeSource', not: 'manual' },
    },
    activeStage: {
      type: 'text',
      label: 'المرحلة المفتوحة أولًا',
      help: 'بنفس اسمها في بلوكات الصفوف',
      showWhen: { field: 'gradeSource', equals: 'manual' },
    },
    image: { type: 'media', label: 'صورة المدرّس', help: 'صورة طولية لشخص — تظهر داخل القوس' },
    nextTag: { type: 'text', label: 'البطاقة: السطر العلوي', help: 'اتركه فارغًا لإخفاء الجرس' },
    nextTitle: { type: 'text', label: 'البطاقة: العنوان', help: 'اتركه فارغًا لإخفاء البطاقة' },
    nextNote: { type: 'text', label: 'البطاقة: الموعد' },
    nextLive: { type: 'boolean', label: 'البطاقة: حصّة مباشرة (جرس أحمر)', default: true },
    align: {
      type: 'select',
      label: 'الشكل',
      options: ['split', 'center'],
      optionLabels: { split: 'نص وصورة', center: 'رأس صفحة' },
      default: 'split',
    },
  },
  blockSchemas: {
    stat: {
      name: 'ملصق رقم',
      settingsSchema: {
        value: { type: 'text', label: 'الرقم', required: true, help: 'تظهر أول ثلاثة ملصقات فقط' },
        label: { type: 'text', label: 'الوصف' },
      },
    },
    grade: {
      name: 'صف دراسي',
      settingsSchema: {
        stage: { type: 'text', label: 'المرحلة', help: STAGE_HELP },
        label: { type: 'text', label: 'اسم الصف', required: true },
        href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=الثالث الثانوي' },
      },
    },
    point: {
      name: 'ميزة في الشريط',
      settingsSchema: {
        label: { type: 'text', label: 'النصّ', required: true, help: 'تظهر أول أربع ميزات' },
        icon: {
          type: 'select',
          label: 'الأيقونة',
          options: ['live', 'exam', 'spark', 'family', 'cal', 'award', 'book', 'shield'],
          optionLabels: { live: 'بثّ مباشر', exam: 'امتحان', spark: 'تدريب', family: 'وليّ الأمر', cal: 'جدول', award: 'شهادة', book: 'كتاب', shield: 'حماية' },
          default: 'live',
        },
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
      title: { type: 'text', label: 'العنوان', help: MARK_HELP },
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
          href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=الفيزياء' },
        },
      },
    },
  },
  {
    key: 'grade-picker',
    name: 'الصفوف الدراسية',
    icon: 'stack',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان', help: MARK_HELP },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      source: {
        type: 'select',
        label: 'مصدر الصفوف',
        options: ['categories', 'manual'],
        optionLabels: { categories: 'مراحل المنصّة وصفوفها (من «الكورسات ← المراحل والصفوف»)', manual: 'صفوف يدوية' },
        default: 'categories',
        help: 'عند عدم وجود مراحل في المنصّة تظهر الصفوف اليدوية.',
      },
      categories: { type: 'categories', label: 'المراحل المعروضة', max: 4, help: 'اتركها فارغة لتظهر كل المراحل بترتيب اللوحة.' },
      showCount: { type: 'boolean', label: 'إظهار عدد الكورسات تحت الصف', default: true },
      openStage: {
        type: 'course-category',
        label: 'المرحلة المفتوحة أولًا',
        help: 'اختيار صف يفتح مرحلته.',
        emptyLabel: 'أول مرحلة بترتيب العرض',
        showWhen: { field: 'source', not: 'manual' },
      },
      activeStage: {
        type: 'text',
        label: 'المرحلة المفتوحة أولًا',
        help: 'بنفس اسمها في بلوكات الصفوف',
        showWhen: { field: 'source', equals: 'manual' },
      },
      buttonLabel: { type: 'text', label: 'نص الرابط', help: 'مثل: كل الكورسات' },
      buttonHref: { type: 'url', label: 'الرابط' },
      background: { ...BAND, default: 'tint' },
    },
    blockSchemas: {
      grade: {
        name: 'صف دراسي',
        settingsSchema: {
          stage: { type: 'text', label: 'المرحلة', help: STAGE_HELP },
          number: { type: 'text', label: 'الرقم الكبير', help: 'مثل: ٣' },
          label: { type: 'text', label: 'اسم الصف', required: true },
          note: { type: 'text', label: 'سطر تحت الاسم', help: 'مثل: ١٢ كورسًا' },
          href: { type: 'url', label: 'الرابط', help: 'مثل: /courses?q=الثالث الثانوي' },
        },
      },
    },
  },
  {
    key: 'timetable',
    name: 'جدول الأسبوع',
    icon: 'calendar',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان', help: MARK_HELP },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      buttonLabel: { type: 'text', label: 'نص الرابط' },
      buttonHref: { type: 'url', label: 'الرابط', help: 'مثل: /account/schedule' },
      schedule: {
        type: 'schedule',
        label: 'من جدول المنصّة',
        default: true,
        help: 'تظهر مواعيد قوالب الجدول المنشورة تلقائيًّا، وعند عدم وجودها تظهر الحصص اليدوية.',
      },
      days: { type: 'text', label: 'الأيام بالترتيب', required: true, help: 'للحصص اليدوية: مفصولة بفاصلة، والحصص تُكتب بنفس الأسماء' },
      startHour: { type: 'number', label: 'أول ساعة', help: 'من ٠ إلى ٢٣ — ١٦ تعني ٤ مساءً', min: 0, max: 23, default: 16 },
      hours: { type: 'number', label: 'عدد الساعات', min: 1, max: 14, default: 6 },
      liveLabel: { type: 'text', label: 'شارة الحصّة المباشرة' },
      background: BAND,
    },
    blockSchemas: {
      slot: {
        name: 'حصّة',
        settingsSchema: {
          day: { type: 'text', label: 'اليوم', required: true, help: 'بنفس اسمه في «الأيام بالترتيب»' },
          start: { type: 'text', label: 'من', required: true, help: 'مثل: 16:00' },
          end: { type: 'text', label: 'إلى', required: true, help: 'مثل: 18:00' },
          title: { type: 'text', label: 'العنوان', required: true },
          place: { type: 'text', label: 'المكان أو المجموعة' },
          tone: { type: 'number', label: 'لون المادّة', help: 'من ٠ إلى ٥ — المادّة نفسها بنفس الرقم', min: 0, max: 5 },
          live: { type: 'boolean', label: 'حصّة مباشرة', default: false },
        },
      },
    },
  },
  {
    key: 'classroom',
    name: 'الفصل الافتراضي',
    icon: 'layout-grid',
    maxInstances: null,
    settingsSchema: {
      eyebrow: { type: 'text', label: 'سطر علوي' },
      title: { type: 'text', label: 'العنوان', help: MARK_HELP },
      subtitle: { type: 'textarea', label: 'النص التعريفي' },
      background: BAND,
    },
    blockSchemas: {
      room: {
        name: 'ميزة',
        settingsSchema: {
          art: {
            type: 'select',
            label: 'الواجهة المصغّرة',
            options: ['lessons', 'exam', 'practice', 'guardian', 'schedule', 'certificate'],
            optionLabels: { lessons: 'مشغّل الحصص', exam: 'سؤال امتحان', practice: 'سلسلة التدريب', guardian: 'رسالة وليّ الأمر', schedule: 'موعد', certificate: 'شهادة' },
            default: 'lessons',
          },
          title: { type: 'text', label: 'العنوان', required: true },
          text: { type: 'textarea', label: 'الوصف' },
          image: { type: 'media', label: 'المشغّل: الصورة' },
          uiTitle: { type: 'textarea', label: 'الواجهة: النصّ', help: 'الرسالة أو الاسم أو أيام الأسبوع (حروف بمسافات). ضع [كلمة] لتظهر بخطّ عريض في الرسالة' },
          uiNote: { type: 'text', label: 'الواجهة: سطر توضيحي' },
          uiValue: { type: 'text', label: 'الواجهة: قيمة', help: 'الرقم على المشغّل، أو عدد الأيام المكتملة، أو رمز الشهادة' },
          option1: { type: 'text', label: 'السؤال: الاختيار الأول' },
          option2: { type: 'text', label: 'السؤال: الاختيار الصحيح' },
          option3: { type: 'text', label: 'السؤال: الاختيار الثالث' },
        },
      },
    },
  },
];

const withSearch = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T => ({
  ...widget,
  settingsSchema: { ...widget.settingsSchema, showSearch: { type: 'boolean', label: 'إظهار خانة البحث', default: true } },
});

const withBand = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T =>
  widget.settingsSchema.background ? { ...widget, settingsSchema: { ...widget.settingsSchema, background: BAND } } : widget;

const withCtaSeal = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T => ({
  ...widget,
  settingsSchema: {
    ...widget.settingsSchema,
    secondLabel: { type: 'text', label: 'الزر الثانوي' },
    secondHref: { type: 'url', label: 'رابط الزر الثانوي' },
    sealValue: { type: 'text', label: 'الملصق: النصّ الكبير', help: 'اتركه فارغًا لإخفاء الملصق' },
    sealLabel: { type: 'text', label: 'الملصق: السطر الصغير' },
  },
});

const withAuthArt = <T extends { settingsSchema: Record<string, unknown> }>(widget: T): T => ({
  ...widget,
  settingsSchema: {
    ...widget.settingsSchema,
    sealValue: { type: 'text', label: 'اللوحة: الملصق — النصّ الكبير', help: 'اتركه فارغًا لإخفاء الملصق' },
    sealLabel: { type: 'text', label: 'اللوحة: الملصق — السطر الصغير' },
    noteTag: { type: 'text', label: 'اللوحة: البطاقة — السطر العلوي' },
    noteTitle: { type: 'text', label: 'اللوحة: البطاقة — العنوان', help: 'اتركه فارغًا لإخفاء البطاقة' },
    noteText: { type: 'text', label: 'اللوحة: البطاقة — السطر الثاني' },
  },
});

const widgetCatalog = [
  ...ADWAA_CATALOG.widgetCatalog.filter((widget) => widget.key !== 'timetable').map((widget) => {
    if (widget.key === 'hero') return HERO;
    if (widget.key === 'site-header') return withSearch(widget as never);
    if (widget.key === 'cta') return withCtaSeal(widget as never);
    if (widget.key === 'auth-form') return withAuthArt(widget as never);
    return withBand(widget as never);
  }),
  ...NEW_WIDGETS,
];

const SEARCH = (q: string) => `/courses?q=${q}`;

const HOME = {
  key: HOME_PAGE_KEY,
  title: 'الرئيسية',
  slug: '/',
  sections: [
    {
      widget: 'hero',
      settings: {
        badge: 'العام الدراسي ٢٠٢٦ / ٢٠٢٧',
        title: 'ذاكر مع [نخبة المدرّسين] من منزلك',
        subtitle: 'حصص مسجّلة ومباشرة، وامتحانات بنتيجة فورية، وتدريب يومي، وتقرير شهري يصل إلى وليّ الأمر.',
        buttonLabel: 'ابدأ مجانًا',
        buttonHref: '/account/login',
        secondLabel: 'تصفّح الكورسات',
        secondHref: '/courses',
        pickerLabel: 'اختر صفّك الدراسي',
        activeStage: 'الثانوية',
        image: PHOTO.hero,
        nextTag: 'حصّة مباشرة قريبًا',
        nextTitle: 'مراجعة الباب الثالث — فيزياء',
        nextNote: 'السبت، ٧:٠٠ مساءً',
        nextLive: true,
        align: 'split',
      },
      blocks: [
        { type: 'stat', settings: { value: '+١٢ ألف', label: 'طالب وطالبة' } },
        { type: 'stat', settings: { value: '٩٤٪', label: 'نسبة النجاح' } },
        { type: 'stat', settings: { value: '٤٫٩', label: 'التقييم' } },
        { type: 'grade', settings: { stage: 'الابتدائية', label: 'الصف السادس', href: SEARCH('السادس الابتدائي') } },
        { type: 'grade', settings: { stage: 'الابتدائية', label: 'الصف الخامس', href: SEARCH('الخامس الابتدائي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', label: 'الصف الثالث', href: SEARCH('الثالث الإعدادي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', label: 'الصف الثاني', href: SEARCH('الثاني الإعدادي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', label: 'الصف الأول', href: SEARCH('الأول الإعدادي') } },
        { type: 'grade', settings: { stage: 'الثانوية', label: 'الصف الثالث', href: SEARCH('الثالث الثانوي') } },
        { type: 'grade', settings: { stage: 'الثانوية', label: 'الصف الثاني', href: SEARCH('الثاني الثانوي') } },
        { type: 'grade', settings: { stage: 'الثانوية', label: 'الصف الأول', href: SEARCH('الأول الثانوي') } },
        { type: 'point', settings: { label: 'حصص مباشرة ومسجّلة', icon: 'live' } },
        { type: 'point', settings: { label: 'امتحانات بنتيجة فورية', icon: 'exam' } },
        { type: 'point', settings: { label: 'تدريب يومي قصير', icon: 'spark' } },
        { type: 'point', settings: { label: 'تقرير لوليّ الأمر', icon: 'family' } },
      ],
    },
    {
      widget: 'instructors',
      settings: { eyebrow: 'المدرّسون', title: 'تعلّم مع [أفضل] المدرّسين', buttonLabel: 'عرض الكل', buttonHref: '/courses', background: 'default' },
      blocks: [
        { type: 'instructor', settings: { name: 'أ. منى سالم', role: 'الفيزياء', image: PHOTO.hero } },
        { type: 'instructor', settings: { name: 'أ. ريم عادل', role: 'الكيمياء', image: PHOTO.student } },
        { type: 'instructor', settings: { name: 'أ. أحمد فؤاد', role: 'الرياضيات', image: PHOTO.mentor } },
        { type: 'instructor', settings: { name: 'أ. هالة سمير', role: 'اللغة العربية', image: PHOTO.smile } },
        { type: 'instructor', settings: { name: 'أ. كريم حسن', role: 'الأحياء', image: PHOTO.suit } },
        { type: 'instructor', settings: { name: 'أ. سارة نبيل', role: 'اللغة الإنجليزية', image: PHOTO.seven } },
      ],
    },
    {
      widget: 'grade-picker',
      settings: { eyebrow: 'الصفوف', title: 'ابدأ من [صفّك]', subtitle: 'اختر المرحلة ثم الصف لترى كورساته.', activeStage: 'الثانوية', background: 'tint' },
      blocks: [
        { type: 'grade', settings: { stage: 'الابتدائية', number: '٦', label: 'الصف السادس الابتدائي', note: 'تأسيس قبل الإعدادية', href: SEARCH('السادس الابتدائي') } },
        { type: 'grade', settings: { stage: 'الابتدائية', number: '٥', label: 'الصف الخامس الابتدائي', note: 'الحساب والقراءة', href: SEARCH('الخامس الابتدائي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', number: '٣', label: 'الصف الثالث الإعدادي', note: 'الشهادة الإعدادية', href: SEARCH('الثالث الإعدادي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', number: '٢', label: 'الصف الثاني الإعدادي', href: SEARCH('الثاني الإعدادي') } },
        { type: 'grade', settings: { stage: 'الإعدادية', number: '١', label: 'الصف الأول الإعدادي', href: SEARCH('الأول الإعدادي') } },
        { type: 'grade', settings: { stage: 'الثانوية', number: '٣', label: 'الصف الثالث الثانوي', note: 'الثانوية العامة', href: SEARCH('الثالث الثانوي') } },
        { type: 'grade', settings: { stage: 'الثانوية', number: '٢', label: 'الصف الثاني الثانوي', href: SEARCH('الثاني الثانوي') } },
        { type: 'grade', settings: { stage: 'الثانوية', number: '١', label: 'الصف الأول الثانوي', href: SEARCH('الأول الثانوي') } },
      ],
    },
    {
      widget: 'course-posters',
      settings: { eyebrow: 'الكورسات', title: 'كورسات [الفصل الدراسي الأول]', courses: [], buttonLabel: 'كل الكورسات', buttonHref: '/courses' },
      blocks: [
        { type: 'chip', settings: { label: 'الفيزياء', href: SEARCH('الفيزياء') } },
        { type: 'chip', settings: { label: 'الكيمياء', href: SEARCH('الكيمياء') } },
        { type: 'chip', settings: { label: 'الرياضيات', href: SEARCH('الرياضيات') } },
        { type: 'chip', settings: { label: 'العربية', href: SEARCH('العربية') } },
      ],
    },
    {
      widget: 'timetable',
      settings: {
        eyebrow: 'مواعيد الأسبوع',
        title: 'جدول [الحصص] هذا الأسبوع',
        subtitle: 'المواعيد الكاملة لمجموعتك تظهر في «جدولي» بعد التسجيل.',
        buttonLabel: 'جدولي',
        buttonHref: '/account/schedule',
        days: 'السبت، الأحد، الاثنين، الثلاثاء، الأربعاء، الخميس',
        startHour: 16,
        hours: 6,
        liveLabel: 'مباشرة',
      },
      blocks: [
        { type: 'slot', settings: { day: 'السبت', start: '16:00', end: '18:00', title: 'فيزياء ٣ث', place: 'مجموعة أ — أونلاين', tone: 0 } },
        { type: 'slot', settings: { day: 'السبت', start: '19:00', end: '21:00', title: 'مراجعة الباب الثالث', place: 'مباشرة', tone: 0, live: true } },
        { type: 'slot', settings: { day: 'الأحد', start: '17:00', end: '18:00', title: 'كيمياء ٢ث', place: 'سنتر المعادي', tone: 1 } },
        { type: 'slot', settings: { day: 'الأحد', start: '20:00', end: '22:00', title: 'رياضيات ٣ع', place: 'أونلاين', tone: 2 } },
        { type: 'slot', settings: { day: 'الاثنين', start: '16:00', end: '17:00', title: 'أحياء ٣ث', place: 'أونلاين', tone: 4 } },
        { type: 'slot', settings: { day: 'الاثنين', start: '18:00', end: '20:00', title: 'فيزياء ٣ث', place: 'مجموعة ب', tone: 0 } },
        { type: 'slot', settings: { day: 'الثلاثاء', start: '17:00', end: '19:00', title: 'العربية', place: 'سنتر مدينة نصر', tone: 3 } },
        { type: 'slot', settings: { day: 'الثلاثاء', start: '20:00', end: '21:00', title: 'امتحان شهري', place: 'فيزياء', tone: 5 } },
        { type: 'slot', settings: { day: 'الأربعاء', start: '16:00', end: '18:00', title: 'الإنجليزية ١ث', place: 'أونلاين', tone: 5 } },
        { type: 'slot', settings: { day: 'الأربعاء', start: '19:00', end: '21:00', title: 'كيمياء ٢ث', place: 'مجموعة ب', tone: 1 } },
        { type: 'slot', settings: { day: 'الخميس', start: '17:00', end: '19:00', title: 'حلّ امتحانات', place: 'فيزياء — مباشرة', tone: 0 } },
      ],
    },
    {
      widget: 'classroom',
      settings: { eyebrow: 'الفصل الافتراضي', title: 'كل ما في [الفصل] وأكثر', subtitle: 'كل ما يظهر هنا ميزة تعمل في المنصّة الآن.' },
      blocks: [
        { type: 'room', settings: { art: 'lessons', title: 'حصص مباشرة ومسجّلة', text: 'شاهد في أي وقت، والمشغّل يكمل من حيث توقّفت على أي جهاز. ورقم هاتفك علامة مائية تحمي المحتوى.', image: PHOTO.mentor, uiNote: 'مباشر الآن', uiValue: '01012345678' } },
        { type: 'room', settings: { art: 'exam', title: 'امتحانات بنتيجة فورية', text: 'الوقت من الخادم، والتصحيح تلقائي.', option1: 'التسارع ثابت', option2: 'السرعة ثابتة', option3: 'الإزاحة صفر' } },
        { type: 'room', settings: { art: 'practice', title: 'تدريب يومي', text: 'ثمانية أسئلة، ويعود إليك ما أخطأت فيه.', uiTitle: 'س ح ن ث ر خ ج', uiValue: '5' } },
        { type: 'room', settings: { art: 'guardian', title: 'تقرير يصل إلى وليّ الأمر', text: 'نتيجة كل امتحان فور إعلانها، وملخّص شهري — بعد موافقة وليّ الأمر، ويمكنه الإيقاف في أي وقت.', uiTitle: 'نتيجة [يوسف] في امتحان الباب الثالث — فيزياء: [٢٧ من ٣٠]. للاستفسار: ٠١٠١٢٣٤٥٦٧٨', uiNote: '٨:١٢ م' } },
      ],
    },
    {
      widget: 'testimonials',
      settings: { eyebrow: 'آراء الطلاب', title: 'قالوا [بعد النتيجة]', background: 'tint' },
      blocks: [
        { type: 'quote', settings: { text: 'الامتحان بعد كل باب جعلني أعرف موضع ضعفي قبل الامتحان الحقيقي، والتدريب اليومي لا يأخذ أكثر من عشر دقائق.', name: 'ملك أشرف', role: 'الصف الثالث الثانوي', image: PHOTO.student } },
        { type: 'quote', settings: { text: 'أشاهد الحصّة المسجّلة مرّة ثانية قبل النوم، والمشغّل يبدأ من حيث توقّفت.', name: 'عمر طارق', role: 'الصف الثاني الثانوي', image: PHOTO.mentor } },
        { type: 'quote', settings: { text: 'تصلني نتيجة كل امتحان على واتساب، فأعرف مستوى ابنتي دون أن أسأل.', name: 'والدة مريم', role: 'وليّة أمر', image: PHOTO.smile } },
      ],
    },
    {
      widget: 'pricing',
      settings: { eyebrow: 'الباقات', title: 'اختر [باقتك]', subtitle: 'كل باقة مرتبطة بكورسات المدرّس الحقيقية.', planIds: [], placement: 'center', width: 'wide', background: 'default' },
      blocks: [],
    },
    {
      widget: 'faq',
      settings: { title: 'قبل أن [تبدأ]', subtitle: 'لم تجد إجابتك؟ تواصل معنا.', background: 'default' },
      blocks: [
        { type: 'question', settings: { question: 'هل يمكن مشاهدة الحصّة أكثر من مرّة؟', answer: 'نعم، الحصص المسجّلة متاحة طوال مدّة اشتراكك، والمشغّل يكمل من حيث توقّفت.' } },
        { type: 'question', settings: { question: 'كيف يعرف وليّ الأمر النتيجة؟', answer: 'بعد موافقته تصله نتيجة كل امتحان فور إعلانها، وتقرير شهري، عبر واتساب أو البريد.' } },
        { type: 'question', settings: { question: 'ما طرق الدفع المتاحة؟', answer: 'تظهر طرق الدفع المتاحة في صفحة إتمام الاشتراك.' } },
      ],
    },
    {
      widget: 'cta',
      settings: {
        title: 'الحصّة الأولى [مجانية]',
        subtitle: 'أنشئ حسابك ببريدك الإلكتروني، وابدأ من الصف الذي تدرس فيه.',
        buttonLabel: 'أنشئ حسابك',
        buttonHref: '/account/login',
        secondLabel: 'تصفّح الكورسات',
        secondHref: '/courses',
        sealValue: 'مجانًا',
        sealLabel: 'الحصّة الأولى',
      },
      blocks: [],
    },
  ],
};

export const HESSA_CATALOG = {
  ...ADWAA_CATALOG,
  key: 'hessa',
  name: 'حصّة',
  description: 'قالب لمدرّسي المدارس: الاختيار بالصفّ، وجدول الحصص الأسبوعي، والفصل الافتراضي، وأرقامك على ملصقات بلون منصّتك.',

  layoutKey: 'hessa',
  layoutVersion: 'v1',

  designTokens: {
    colors: { primary: '#2346d8', onPrimary: '#ffffff', bg: '#f8f9fd', surface: '#ffffff', ink: '#151a2e', muted: '#666d85', line: '#e3e6ef' },
    fonts: { body: 'tajawal', heading: 'baloo' },
    radii: { sm: '11px', md: '18px', lg: '30px' },
    spacing: { section: '72px', gutter: '24px' },
    shadows: { card: '0 0 0 1px rgb(20 20 60 / 7%), 0 14px 30px -24px rgb(20 20 60 / 35%)' },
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
            title: 'أهلًا [بك]',
            subtitle: 'أدخل بريدك الإلكتروني وسنرسل إليك رمزًا للدخول.',
            image: PHOTO.student,
            sealValue: '٥',
            sealLabel: 'أيام متتالية',
            noteTag: 'حصّتك القادمة',
            noteTitle: 'مراجعة الباب الثالث',
            noteText: 'السبت، ٧:٠٠ مساءً',
          },
        })),
      };
    }
    if (page.key !== HEADER_GROUP_KEY) return page;
    return {
      ...page,
      sections: [
        { widget: 'announcement-bar', settings: { text: 'الحجز المبكّر لكورسات الفصل الدراسي الأول متاح الآن', href: '/courses', dismissible: true, marquee: false }, blocks: [] },
        ...page.sections.map((section) => ({ ...section, settings: { ...section.settings, showSearch: true, ctaLabel: 'أنشئ حسابك' } })),
      ],
    };
  }),
};
