import { ACCOUNT_PAGE_KEY, DEFAULT_GROUPS_ORDER, FOOTER_GROUP_KEY, GROUP_SLUG_PREFIX, HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { BLOG_TEMPLATE_PAGES, BLOG_WIDGETS } from './blog-catalog.seed';
import { ACCOUNT_PAGE_SLUG } from '@academyos/constants';
import { ThemePageKind, WidgetZone } from '@academyos/enums';

const FONT_KEYS = ['plex-arabic', 'cairo', 'tajawal', 'almarai', 'noto-kufi', 'readex'];

const FONT_LABELS: Record<string, string> = {
  'plex-arabic': 'IBM Plex Sans Arabic',
  cairo: 'Cairo — القاهرة',
  tajawal: 'Tajawal — تجوال',
  almarai: 'Almarai — المراعي',
  'noto-kufi': 'Noto Kufi — كوفي',
  readex: 'Readex Pro',
};

const heading = (required = false) => ({
  eyebrow: { type: 'text', label: 'سطر علوي' },
  title: {
    type: 'text',
    label: 'العنوان',
    required,
    help: 'حُطّ [كلمة] بين قوسين مربعين عشان تتعلّم بلون المنصّة',
  },
  subtitle: { type: 'textarea', label: 'النص التعريفي' },
});

const button = (labelText = 'نص الزر') => ({
  buttonLabel: { type: 'text', label: labelText },
  buttonHref: { type: 'url', label: 'رابط الزر' },
});

const columns = (fallback = 3) => ({
  columns: {
    type: 'select',
    label: 'عدد الأعمدة',
    options: ['2', '3', '4'],
    optionLabels: { '2': 'عمودين', '3': 'تلات أعمدة', '4': 'أربع أعمدة' },
    default: String(fallback),
  },
});

const background = {
  background: {
    type: 'select',
    label: 'الخلفية',
    options: ['default', 'surface'],
    optionLabels: { default: 'عادية', surface: 'رمادية' },
    default: 'default',
  },
};

export const ACADEMY_CATALOG = {
  key: 'academy-classic',
  layoutKey: 'academy',
  layoutVersion: 'v3',

  designTokens: {
    colors: {
      primary: '#1d4ed8',
      onPrimary: '#ffffff',
      bg: '#ffffff',
      surface: '#f4f6fb',
      ink: '#0d1425',
      muted: '#5a6478',
      line: '#e3e8f2',
    },
    fonts: { body: 'plex-arabic', heading: 'plex-arabic' },
    radii: { sm: '10px', md: '18px', lg: '28px' },
    spacing: { section: '96px', gutter: '22px' },
    shadows: { card: '0 1px 2px rgb(13 20 37 / 5%), 0 12px 32px -8px rgb(13 20 37 / 10%)' },
  },

  settingsSchema: {
    colors: {
      primary: { type: 'color', label: 'اللون الأساسي' },
      onPrimary: { type: 'color', label: 'لون النص فوق الأساسي' },
      bg: { type: 'color', label: 'الخلفية' },
      surface: { type: 'color', label: 'خلفية الأقسام' },
      ink: { type: 'color', label: 'لون النص' },
      muted: { type: 'color', label: 'النص الثانوي' },
      line: { type: 'color', label: 'الحدود' },
    },
    fonts: {
      heading: {
        type: 'select',
        label: 'خط العناوين',
        options: FONT_KEYS,
        optionLabels: FONT_LABELS,
        default: 'plex-arabic',
      },
      body: {
        type: 'select',
        label: 'خط النص',
        options: FONT_KEYS,
        optionLabels: FONT_LABELS,
        default: 'plex-arabic',
      },
    },
  },

  defaultSettings: {},

  widgetCatalog: [
    {
      key: 'hero',
      name: 'واجهة الترحيب',
      icon: 'sparkle',
      maxInstances: 1,
      settingsSchema: {
        badge: { type: 'text', label: 'شارة صغيرة' },
        title: {
          type: 'text',
          label: 'العنوان الرئيسي',
          required: true,
          help: 'حُطّ [كلمة] بين قوسين مربعين عشان تتعلّم بلون المنصّة',
        },
        subtitle: { type: 'textarea', label: 'النص التعريفي' },
        ...button('الزر الأساسي'),
        secondaryLabel: { type: 'text', label: 'الزر الثانوي' },
        secondaryHref: { type: 'url', label: 'رابط الزر الثانوي' },
        bentoColumns: {
          type: 'select',
          label: 'أعمدة الشبكة',
          options: ['2', '3'],
          optionLabels: { '2': 'عمودين', '3': 'تلات أعمدة' },
          default: '3',
        },
        align: {
          type: 'select',
          label: 'الشكل',
          options: ['split', 'center'],
          optionLabels: { split: 'نص وشبكة', center: 'نص في النص' },
          default: 'split',
        },
      },
      blockSchemas: {
        cell: {
          name: 'خانة',
          settingsSchema: {
            kind: {
              type: 'select',
              label: 'النوع',
              options: ['photo', 'note', 'avatars'],
              optionLabels: {
                photo: 'صورة',
                note: 'نص ملوّن',
                avatars: 'نص + صور صغيرة',
              },
              default: 'photo',
            },
            tone: {
              type: 'select',
              label: 'اللون',
              options: ['plain', 'mint', 'lemon', 'lilac', 'sky', 'peach', 'blush'],
              optionLabels: {
                plain: 'لون المنصّة',
                mint: 'نعناعي',
                lemon: 'ليموني',
                lilac: 'بنفسجي فاتح',
                sky: 'سماوي',
                peach: 'خوخي',
                blush: 'وردي',
              },
              default: 'plain',
            },
            image: { type: 'media', label: 'الصورة' },
            title: { type: 'text', label: 'العنوان' },
            text: { type: 'textarea', label: 'النص' },
            images: { type: 'textarea', label: 'صور العنقود — مرجع في كل سطر' },
            tall: { type: 'boolean', label: 'خانة طويلة', default: false },
          },
        },
      },
    },
    {
      key: 'logos',
      name: 'شركات وجهات',
      icon: 'buildings',
      maxInstances: null,
      settingsSchema: {
        title: { type: 'text', label: 'النص الجانبي' },
        ...background,
      },
      blockSchemas: {
        logo: {
          name: 'شعار',
          settingsSchema: {
            name: { type: 'text', label: 'الاسم', required: true },
            image: { type: 'media', label: 'الشعار' },
          },
        },
      },
    },
    {
      key: 'courses',
      name: 'الكورسات',
      icon: 'graduation-cap',
      maxInstances: null,
      settingsSchema: {
        source: {
          type: 'select',
          label: 'مصدر الكورسات',
          options: ['auto', 'manual'],
          optionLabels: { auto: 'كورسات المنصّة', manual: 'كروت يدوية' },
          default: 'auto',
        },
        courses: {
          type: 'courses',
          label: 'الكورسات المعروضة',
          help: 'سيبها فاضية تظهر أحدث الكورسات المنشورة',
          max: 24,
        },
        category: {
          type: 'course-category',
          label: 'من تصنيف',
          help: 'اختياري — عند ترك «الكورسات المعروضة» فارغة تظهر أحدث كورسات هذا التصنيف (والمرحلة تشمل صفوفها).',
        },
        ...heading(),
        ...button('زر «عرض الكل»'),
        layout: {
          type: 'select',
          label: 'العرض',
          options: ['rail', 'grid'],
          optionLabels: { rail: 'صف أفقي', grid: 'شبكة' },
          default: 'rail',
        },
        ...columns(),
        ...background,
      },
      blockSchemas: {
        course: {
          name: 'كورس',
          settingsSchema: {
            title: { type: 'text', label: 'اسم الكورس', required: true },
            description: { type: 'textarea', label: 'وصف مختصر' },
            image: { type: 'media', label: 'صورة الكورس' },
            instructor: { type: 'text', label: 'المدرّس' },
            level: { type: 'text', label: 'المستوى' },
            duration: { type: 'text', label: 'المدة' },
            lessons: { type: 'number', label: 'عدد الدروس' },
            rating: { type: 'number', label: 'التقييم (من ٥)' },
            price: { type: 'text', label: 'السعر' },
            badge: { type: 'text', label: 'شارة' },
            buttonLabel: { type: 'text', label: 'نص الزر' },
            href: { type: 'url', label: 'رابط الكورس' },
          },
        },
      },
    },
    {
      key: 'features',
      name: 'المميزات',
      icon: 'star',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        image: { type: 'media', label: 'صورة جانبية' },
        ...columns(2),
        align: {
          type: 'select',
          label: 'محاذاة العنوان',
          options: ['start', 'center'],
          optionLabels: { start: 'من الجنب', center: 'في النص' },
          default: 'start',
        },
        ...background,
      },
      blockSchemas: {
        feature: {
          name: 'ميزة',
          settingsSchema: {
            icon: { type: 'text', label: 'أيقونة (رمز تعبيري)' },
            title: { type: 'text', label: 'العنوان', required: true },
            text: { type: 'textarea', label: 'الوصف' },
          },
        },
      },
    },
    {
      key: 'course-categories',
      name: 'المراحل والتصنيفات',
      icon: 'stack',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        categories: {
          type: 'categories',
          label: 'التصنيفات المعروضة',
          max: 12,
          help: 'اتركها فارغة لتظهر كل المراحل أو التصنيفات الرئيسية بترتيب اللوحة. اختيار مرحلة يعرضها بصفوفها.',
        },
        layout: {
          type: 'select',
          label: 'الشكل',
          options: ['tabs', 'cards'],
          optionLabels: { tabs: 'تبويب لكل مرحلة وتحته صفوفها', cards: 'بطاقة لكل تصنيف' },
          default: 'tabs',
        },
        openStage: {
          type: 'course-category',
          label: 'المرحلة المفتوحة أولًا',
          help: 'اختيار صف يفتح مرحلته.',
          emptyLabel: 'أول مرحلة بترتيب العرض',
          showWhen: { field: 'layout', not: 'cards' },
        },
        showCount: { type: 'boolean', label: 'إظهار عدد الكورسات', default: true },
        ...button('زر «كل الكورسات»'),
        ...background,
      },
    },
    {
      key: 'timetable',
      name: 'جدول الأسبوع',
      icon: 'calendar',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        ...button('رابط «جدولي»'),
        schedule: {
          type: 'schedule',
          label: 'من جدول المنصّة',
          default: true,
          help: 'تظهر مواعيد قوالب الجدول المنشورة تلقائيًّا، وعند عدم وجودها تظهر الحصص اليدوية.',
        },
        days: { type: 'text', label: 'الأيام بالترتيب', help: 'للحصص اليدوية: مفصولة بفاصلة، والحصص تُكتب بنفس الأسماء' },
        ...background,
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
          },
        },
      },
    },
    {
      key: 'instructors',
      name: 'المدرّسون',
      icon: 'users',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        instructors: {
          type: 'instructors',
          label: 'المدرّسون',
          max: 24,
          help: 'اختر من المدرّسين المضافين في «الكورسات ← المدرّسون». الفارغ = كل المدرّسين الظاهرين.',
        },
        ...button('زر «عرض الكل»'),
        ...background,
      },
      blockSchemas: {
        instructor: {
          name: 'مدرّس',
          settingsSchema: {
            name: { type: 'text', label: 'الاسم', required: true },
            role: { type: 'text', label: 'التخصص' },
            image: { type: 'media', label: 'الصورة' },
            rating: { type: 'number', label: 'التقييم (من ٥)' },
            courses: { type: 'number', label: 'عدد الكورسات' },
          },
        },
      },
    },
    {
      key: 'stats',
      name: 'أرقام',
      icon: 'chart-bar',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        ...columns(4),
        align: {
          type: 'select',
          label: 'محاذاة العنوان',
          options: ['start', 'center'],
          optionLabels: { start: 'من الجنب', center: 'في النص' },
          default: 'center',
        },
        ...background,
      },
      blockSchemas: {
        stat: {
          name: 'رقم',
          settingsSchema: {
            value: { type: 'text', label: 'الرقم', required: true },
            label: { type: 'text', label: 'الوصف' },
          },
        },
      },
    },
    {
      key: 'testimonials',
      name: 'آراء الطلاب',
      icon: 'quotes',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(), ...background },
      blockSchemas: {
        quote: {
          name: 'رأي',
          settingsSchema: {
            text: { type: 'textarea', label: 'الرأي', required: true },
            name: { type: 'text', label: 'الاسم' },
            role: { type: 'text', label: 'الصفة' },
            image: { type: 'media', label: 'الصورة' },
            featured: { type: 'boolean', label: 'إبراز بلون المنصّة', default: false },
          },
        },
      },
    },
    {
      key: 'steps',
      name: 'خطوات',
      icon: 'list-numbers',
      maxInstances: null,
      settingsSchema: { ...heading(), ...background },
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
    {
      key: 'pricing',
      name: 'الباقات',
      icon: 'tag',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        planIds: {
          type: 'offers',
          label: 'الباقات المعروضة',
          help: 'اختر من الباقات التي أنشأتها في صفحة الكورسات، أو اتركها فارغة لعرضها كلها.',
        },
        placement: {
          type: 'select',
          label: 'مكان البطاقات',
          options: ['center', 'start', 'end'],
          optionLabels: { center: 'في المنتصف', start: 'في بداية السطر', end: 'في نهاية السطر' },
          default: 'center',
        },
        width: {
          type: 'select',
          label: 'عرض البطاقات',
          options: ['auto', 'half', 'full'],
          optionLabels: { auto: 'على قدر عددها', half: 'نصف الشاشة', full: 'عرض القسم كله' },
          default: 'auto',
        },
        ...columns(),
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'faq',
      name: 'الأسئلة الشائعة',
      icon: 'question',
      maxInstances: null,
      settingsSchema: { ...heading(), ...background },
      blockSchemas: {
        question: {
          name: 'سؤال',
          settingsSchema: {
            question: { type: 'text', label: 'السؤال', required: true },
            answer: { type: 'textarea', label: 'الإجابة' },
          },
        },
      },
    },
    {
      key: 'gallery',
      name: 'بلاطات كبيرة',
      icon: 'images',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(2), ...background },
      blockSchemas: {
        tile: {
          name: 'بلاطة',
          settingsSchema: {
            eyebrow: { type: 'text', label: 'سطر علوي' },
            title: { type: 'text', label: 'العنوان', required: true },
            image: { type: 'media', label: 'الصورة' },
            buttonLabel: { type: 'text', label: 'نص الزر' },
            href: { type: 'url', label: 'الرابط' },
          },
        },
      },
    },
    {
      key: 'video',
      name: 'فيديو',
      icon: 'play-circle',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        url: { type: 'url', label: 'رابط الفيديو', required: true },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'rich-text',
      name: 'نص',
      icon: 'text-align-right',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        body: { type: 'textarea', label: 'النص', required: true },
        align: {
          type: 'select',
          label: 'محاذاة العنوان',
          options: ['start', 'center'],
          optionLabels: { start: 'من الجنب', center: 'في النص' },
          default: 'start',
        },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'contact',
      name: 'تواصل معنا',
      icon: 'phone',
      maxInstances: 1,
      settingsSchema: {
        ...heading(),
        phone: { type: 'text', label: 'الهاتف' },
        email: { type: 'text', label: 'البريد' },
        address: { type: 'text', label: 'العنوان' },
        hours: { type: 'text', label: 'مواعيد العمل' },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'banner',
      name: 'شريط إعلان',
      icon: 'megaphone',
      maxInstances: null,
      settingsSchema: {
        text: { type: 'text', label: 'النص', required: true },
        ...button(),
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'cta',
      name: 'دعوة للتسجيل',
      icon: 'hand-pointing',
      maxInstances: null,
      settingsSchema: {
        ...heading(true),
        ...button(),
        image: { type: 'media', label: 'الصورة' },
        floatLabel: { type: 'text', label: 'شريحة فوق الصورة' },
        tone: {
          type: 'select',
          label: 'اللون',
          options: ['primary', 'ink'],
          optionLabels: { primary: 'اللون الأساسي', ink: 'غامق' },
          default: 'primary',
        },
      },
      blockSchemas: {
        point: {
          name: 'نقطة',
          settingsSchema: {
            icon: { type: 'text', label: 'أيقونة (رمز تعبيري)' },
            title: { type: 'text', label: 'العنوان', required: true },
            text: { type: 'textarea', label: 'الوصف' },
          },
        },
      },
    },
    {
      key: 'auth-form',
      name: 'فورم الدخول',
      icon: 'sign-in',
      maxInstances: 1,
      settingsSchema: {
        variant: {
          type: 'select',
          label: 'الشكل',
          options: ['card', 'split', 'minimal'],
          optionLabels: {
            card: 'بطاقة في النص',
            split: 'نص وصورة',
            minimal: 'بسيط بلا إطار',
          },
          default: 'card',
        },
        title: { type: 'text', label: 'العنوان', required: true },
        subtitle: { type: 'textarea', label: 'النص التعريفي' },
        submitLabel: { type: 'text', label: 'نص زر الإرسال' },
        codeTitle: { type: 'text', label: 'عنوان خطوة الرمز' },
        image: { type: 'media', label: 'الصورة (لشكل «نص وصورة»)' },
        accent: {
          type: 'select',
          label: 'لون الفورم',
          options: ['primary', 'surface', 'ink'],
          optionLabels: { primary: 'اللون الأساسي', surface: 'فاتح', ink: 'غامق' },
          default: 'primary',
        },
        align: {
          type: 'select',
          label: 'محاذاة النص',
          options: ['center', 'start'],
          optionLabels: { center: 'في النص', start: 'من الجنب' },
          default: 'center',
        },
        askName: { type: 'boolean', label: 'اسأل عن الاسم لأول مرّة', default: true },
        hint: { type: 'text', label: 'ملاحظة تحت الفورم' },
      },
      blockSchemas: {},
    },

    ...BLOG_WIDGETS,
    {
      key: 'announcement-bar',
      name: 'شريط الإعلانات',
      icon: 'megaphone',
      maxInstances: 2,
      zones: [WidgetZone.HEADER],
      settingsSchema: {
        text: { type: 'text', label: 'نص الإعلان', required: true },
        href: { type: 'url', label: 'رابط الإعلان' },
        dismissible: { type: 'boolean', label: 'إظهار زر الإغلاق', default: true },
        marquee: { type: 'boolean', label: 'حركة متواصلة (لو فيه أكتر من رسالة)', default: false },
        background: { type: 'color', label: 'لون الخلفية', default: '#0d1425' },
        color: { type: 'color', label: 'لون النص', default: '#ffffff' },
      },
      blockSchemas: {
        message: {
          name: 'رسالة إضافية',
          settingsSchema: {
            text: { type: 'text', label: 'النص', required: true },
            href: { type: 'url', label: 'الرابط' },
          },
        },
      },
    },
    {
      key: 'site-header',
      name: 'الهيدر الرئيسي',
      icon: 'layout-navbar',
      maxInstances: 1,
      zones: [WidgetZone.HEADER],
      settingsSchema: {
        menu: { type: 'menu', label: 'القائمة الرئيسية', default: 'main-menu' },
        showLogo: { type: 'boolean', label: 'إظهار الشعار', default: true },
        showName: { type: 'boolean', label: 'إظهار اسم المنصّة', default: true },
        logoSize: {
          type: 'select',
          label: 'حجم الشعار',
          options: ['sm', 'md', 'lg'],
          optionLabels: { sm: 'صغير', md: 'متوسط', lg: 'كبير' },
          default: 'md',
        },
        menuAlign: {
          type: 'select',
          label: 'مكان القائمة',
          options: ['start', 'center', 'end'],
          optionLabels: { start: 'جنب الشعار', center: 'في النص', end: 'جنب الزر' },
          default: 'center',
        },
        sticky: { type: 'boolean', label: 'تثبيت عند التمرير', default: true },
        showAccount: { type: 'boolean', label: 'إظهار حساب الطالب', default: true },
        ctaLabel: { type: 'text', label: 'نص الزر (للزائر)', default: 'ابدأ الآن' },
        ctaHref: { type: 'url', label: 'رابط الزر', default: '/account/login' },
        background: { type: 'color', label: 'لون الخلفية' },
        color: { type: 'color', label: 'لون النص' },
      },
      blockSchemas: {},
    },
    {
      key: 'site-footer',
      name: 'الفوتر الرئيسي',
      icon: 'layout-bottombar',
      maxInstances: 1,
      zones: [WidgetZone.FOOTER],
      settingsSchema: {
        showLogo: { type: 'boolean', label: 'إظهار الشعار', default: true },
        description: { type: 'textarea', label: 'وصف المنصّة', default: 'تعلّم في وقتك، من أي مكان.' },
        menu1: { type: 'menu', label: 'القائمة الأولى', default: 'footer-menu' },
        menu1Title: { type: 'text', label: 'عنوان القائمة الأولى', default: 'المنصّة' },
        menu2: { type: 'menu', label: 'القائمة الثانية', default: 'account-menu' },
        menu2Title: { type: 'text', label: 'عنوان القائمة الثانية', default: 'الحساب' },
        showContact: { type: 'boolean', label: 'إظهار بيانات التواصل', default: true },
        phone: { type: 'text', label: 'رقم الهاتف', ltr: true },
        whatsapp: { type: 'text', label: 'واتساب (الرقم بالكود الدولي)', ltr: true },
        email: { type: 'text', label: 'البريد الإلكتروني', ltr: true },
        address: { type: 'text', label: 'العنوان' },
        showSocial: { type: 'boolean', label: 'إظهار التواصل الاجتماعي', default: true },
        facebook: { type: 'url', label: 'Facebook' },
        instagram: { type: 'url', label: 'Instagram' },
        youtube: { type: 'url', label: 'YouTube' },
        tiktok: { type: 'url', label: 'TikTok' },
        x: { type: 'url', label: 'X / Twitter' },
        linkedin: { type: 'url', label: 'LinkedIn' },
        telegram: { type: 'url', label: 'Telegram' },
        showPayments: { type: 'payment-methods', label: 'إظهار طرق الدفع', default: true },
        showLegal: { type: 'boolean', label: 'إظهار روابط الصفحات القانونية', help: 'سياسة الخصوصية والشروط المنشورة من الإعدادات', default: true },
        copyright: { type: 'text', label: 'نص حقوق النشر', help: 'فاضي = © السنة واسم المنصّة' },
        background: { type: 'color', label: 'لون الخلفية' },
        color: { type: 'color', label: 'لون النص' },
      },
      blockSchemas: {},
    },
  ],
  groupsOrder: DEFAULT_GROUPS_ORDER,
  pages: [
    {
      key: HEADER_GROUP_KEY,
      title: 'الهيدر',
      slug: `${GROUP_SLUG_PREFIX}header`,
      kind: ThemePageKind.GROUP,
      sections: [
        {
          widget: 'site-header',
          settings: {
            menu: 'main-menu',
            showLogo: true,
            showName: true,
            logoSize: 'md',
            menuAlign: 'center',
            sticky: true,
            showAccount: true,
            ctaLabel: 'ابدأ الآن',
            ctaHref: '/account/login',
          },
          blocks: [],
        },
      ],
    },
    {
      key: FOOTER_GROUP_KEY,
      title: 'الفوتر',
      slug: `${GROUP_SLUG_PREFIX}footer`,
      kind: ThemePageKind.GROUP,
      sections: [
        {
          widget: 'site-footer',
          settings: {
            showLogo: true,
            description: 'تعلّم في وقتك، من أي مكان.',
            menu1: 'footer-menu',
            menu1Title: 'المنصّة',
            menu2: 'account-menu',
            menu2Title: 'الحساب',
            showContact: true,
            showSocial: true,
            showPayments: true,
            showLegal: true,
          },
          blocks: [],
        },
      ],
    },
    {
      key: HOME_PAGE_KEY,
      title: 'الرئيسية',
      slug: '/',
      sections: [
        {
          widget: 'hero',
          settings: {
            badge: '✦ التسجيل مفتوح',
            title: 'اتعلّم [مهارة] تفتحلك باب شغل',
            subtitle:
              'كورسات عملية من مدرّسين شغّالين في السوق فعلًا — بشهادة تقدر تحطّها في سيرتك الذاتية.',
            buttonLabel: 'ابدأ مجانًا',
            buttonHref: '/account/login',
            secondaryLabel: 'تصفّح الكورسات',
            secondaryHref: '/courses',
            bentoColumns: '3',
            align: 'split',
          },
          blocks: [
            {
              type: 'cell',
              settings: { kind: 'photo', image: 'asset://learner-mint', tall: true },
            },
            {
              type: 'cell',
              settings: {
                kind: 'avatars',
                tone: 'mint',
                title: 'شهادات معتمدة',
                text: 'تضيف قيمة حقيقية لمسارك المهني.',
                images:
                  'asset://learner-sky\nasset://mentor-lilac\nasset://learner-lemon\nasset://learner-mint\nasset://learner-sky',
                tall: true,
              },
            },
            {
              type: 'cell',
              settings: { kind: 'photo', image: 'asset://learner-sky', tall: true },
            },
            {
              type: 'cell',
              settings: {
                kind: 'note',
                tone: 'lemon',
                title: 'مدرّسون خبراء',
                text: 'تعلّم مباشرة من ناس شغّالة في المجال فعلًا.',
              },
            },
            {
              type: 'cell',
              settings: { kind: 'photo', image: 'asset://learner-lemon', tall: true },
            },
            {
              type: 'cell',
              settings: {
                kind: 'note',
                tone: 'lilac',
                title: 'في أي وقت ومن أي مكان',
                text: 'الدروس متاحة دايمًا — ذاكر لما يناسبك.',
              },
            },
          ],
        },
        {
          widget: 'logos',
          settings: { title: 'بيثقوا فينا', background: 'surface' },
          blocks: [
            { type: 'logo', settings: { name: 'وزارة التعليم' } },
            { type: 'logo', settings: { name: 'غرفة الصناعة' } },
            { type: 'logo', settings: { name: 'نقابة المهندسين' } },
            { type: 'logo', settings: { name: 'مؤسسة التدريب' } },
          ],
        },
        {
          widget: 'courses',
          settings: {
            eyebrow: 'الأكثر طلبًا',
            title: 'تحب [تتعلّم] إيه النهاردة؟',
            subtitle: 'كورسات مبنية على مشاريع حقيقية — مش نظريات.',
            buttonLabel: 'كل الكورسات',
            buttonHref: '/courses',
            layout: 'rail',
          },
          blocks: [
            {
              type: 'course',
              settings: {
                image: 'asset://course-design',
                title: 'أساسيات التصميم الجرافيكي',
                description: 'من الفكرة للتنفيذ: الألوان والتكوين والهوية البصرية.',
                instructor: 'منى عبد الرحمن',
                level: 'مبتدئ',
                duration: '١٢ ساعة',
                lessons: 34,
                rating: 5,
                badge: 'جديد',
                buttonLabel: 'اشترك دلوقتي',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                image: 'asset://course-data',
                title: 'تحليل البيانات بـ Excel و SQL',
                description: 'اقرا الأرقام واطلّع منها قرارات تنفع شغلك.',
                instructor: 'أحمد سمير',
                level: 'متوسط',
                duration: '١٨ ساعة',
                lessons: 52,
                rating: 5,
                buttonLabel: 'اشترك دلوقتي',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                image: 'asset://course-marketing',
                title: 'التسويق الرقمي من الصفر',
                description: 'حملات تجيب عملاء فعلًا — مش متابعين بس.',
                instructor: 'سارة فؤاد',
                level: 'مبتدئ',
                duration: '٩ ساعات',
                lessons: 28,
                rating: 4,
                buttonLabel: 'اشترك دلوقتي',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                image: 'asset://course-code',
                title: 'تطوير واجهات الويب',
                description: 'HTML و CSS و JavaScript بمشروع كامل في الآخر.',
                instructor: 'كريم السيد',
                level: 'متقدّم',
                duration: '٢٦ ساعة',
                lessons: 71,
                rating: 5,
                buttonLabel: 'اشترك دلوقتي',
                href: '/courses',
              },
            },
          ],
        },
        {
          widget: 'features',
          settings: {
            eyebrow: 'ليه إحنا',
            title: 'طريقة [أحسن] للتعلّم',
            image: 'asset://panel-sky',
            columns: '2',
            background: 'surface',
          },
          blocks: [
            {
              type: 'feature',
              settings: {
                icon: '🎯',
                title: 'مدرّسون من السوق',
                text: 'كل مدرّس شغّال في مجاله دلوقتي — بيعلّمك اللي بيحصل فعلًا.',
              },
            },
            {
              type: 'feature',
              settings: {
                icon: '🛠️',
                title: 'مشاريع مش امتحانات',
                text: 'بتخرج بشغل تقدر تعرضه، مش بدرجة في ورقة.',
              },
            },
            {
              type: 'feature',
              settings: {
                icon: '🎓',
                title: 'شهادة معتمدة',
                text: 'بتثبت اللي اتعلمته وبتفرق في سيرتك الذاتية.',
              },
            },
            {
              type: 'feature',
              settings: {
                icon: '⏱️',
                title: 'في وقتك إنت',
                text: 'الدروس متاحة دايمًا — ذاكر لما يناسبك.',
              },
            },
          ],
        },
        {
          widget: 'stats',
          settings: { title: 'أرقام بتتكلّم', columns: '4', align: 'center' },
          blocks: [
            { type: 'stat', settings: { value: '+٥٠٠٠', label: 'طالب مسجّل' } },
            { type: 'stat', settings: { value: '+١٢٠', label: 'كورس' } },
            { type: 'stat', settings: { value: '٤٫٨', label: 'متوسط التقييم' } },
            { type: 'stat', settings: { value: '+٤٠', label: 'مدرّس' } },
          ],
        },
        {
          widget: 'instructors',
          settings: {
            eyebrow: 'الفريق',
            title: 'اتعرّف على [مدرّسينك]',
            subtitle: 'مش مجرّد شرح — خبرة سنين بتتنقل لك.',
            background: 'surface',
          },
          blocks: [
            {
              type: 'instructor',
              settings: {
                name: 'منى عبد الرحمن',
                role: 'تصميم جرافيكي',
                image: 'asset://learner-lemon',
                rating: 5,
                courses: 6,
              },
            },
            {
              type: 'instructor',
              settings: {
                name: 'أحمد سمير',
                role: 'تحليل بيانات',
                image: 'asset://mentor-lilac',
                rating: 5,
                courses: 4,
              },
            },
            {
              type: 'instructor',
              settings: {
                name: 'سارة فؤاد',
                role: 'تسويق رقمي',
                image: 'asset://learner-sky',
                rating: 4,
                courses: 5,
              },
            },
            {
              type: 'instructor',
              settings: {
                name: 'كريم السيد',
                role: 'تطوير ويب',
                image: 'asset://learner-mint',
                rating: 5,
                courses: 8,
              },
            },
          ],
        },
        {
          widget: 'pricing',
          settings: {
            eyebrow: 'الباقات',
            title: 'اختر ما [يناسبك]',
            subtitle: 'كل باقة تفتح الكورسات المذكورة فيها — ادفع مرّة واحدة ويُفتح الوصول على حسابك.',
            planIds: [],
            placement: 'center',
            width: 'auto',
          },
          blocks: [],
        },
        {
          widget: 'cta',
          settings: {
            eyebrow: 'للمدرّسين',
            title: 'حوّل [خبرتك] لدخل',
            subtitle: 'شارك اللي تعرفه مع آلاف الطلاب، وإحنا بنتكفّل بالباقي.',
            buttonLabel: 'انضم كمدرّس',
            buttonHref: '/contact',
            tone: 'primary',
            image: 'asset://panel-lilac',
            floatLabel: '+١٢٠ كورس منشور',
          },
          blocks: [
            {
              type: 'point',
              settings: {
                icon: '📣',
                title: 'جمهور أوسع',
                text: 'خلّي خبرتك توصل لناس أكتر.',
              },
            },
            {
              type: 'point',
              settings: {
                icon: '✏️',
                title: 'إنشاء سهل',
                text: 'ارفع دروسك وانشر من غير تعقيد.',
              },
            },
            {
              type: 'point',
              settings: {
                icon: '📈',
                title: 'اسم أقوى',
                text: 'ابني سمعتك في مجالك.',
              },
            },
            {
              type: 'point',
              settings: {
                icon: '💰',
                title: 'دخل مستمر',
                text: 'اكسب وإنت بتساعد غيرك يكبر.',
              },
            },
          ],
        },
        {
          widget: 'testimonials',
          settings: {
            eyebrow: 'آراء',
            title: 'الطلاب بيقولوا [إيه]؟',
            columns: '3',
          },
          blocks: [
            {
              type: 'quote',
              settings: {
                text: 'أول مرّة أحس إني بتعلّم حاجة أقدر أستخدمها بكرة في شغلي.',
                name: 'محمود حسن',
                role: 'مصمّم',
              },
            },
            {
              type: 'quote',
              settings: {
                text: 'الشرح بسيط والمشاريع عملية. خلّصت الكورس وعندي شغل أعرضه فعلًا، ودي كانت أهم حاجة بالنسبة لي.',
                name: 'نورهان علي',
                role: 'محلّلة بيانات',
                featured: true,
              },
            },
            {
              type: 'quote',
              settings: {
                text: 'المدرّس بيرد على الأسئلة بجد، مش بيسيبك لوحدك.',
                name: 'يوسف إبراهيم',
                role: 'طالب',
              },
            },
          ],
        },
        {
          widget: 'faq',
          settings: {
            title: 'أسئلة [بتتكرر]',
            background: 'surface',
          },
          blocks: [
            {
              type: 'question',
              settings: {
                question: 'محتاج خبرة سابقة؟',
                answer: 'لأ. كل كورس مكتوب عليه المستوى، وفيه كورسات من الصفر تمامًا.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'الشهادة معتمدة؟',
                answer: 'أيوه، وبتتصدر باسمك فور ما تخلّص الكورس وتعدّي التقييم النهائي.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'أقدر أذاكر في أي وقت؟',
                answer: 'الدروس متاحة دايمًا وبتقدر ترجعلها بعد ما تخلّص.',
              },
            },
          ],
        },
        {
          widget: 'contact',
          settings: {
            title: 'محتاج [مساعدة]؟',
            subtitle: 'فريقنا موجود للرد على أسئلتك.',
            email: 'info@example.com',
            hours: 'من السبت للخميس · ٩ص — ٥م',
          },
          blocks: [],
        },
      ],
    },
    {
      key: 'about',
      title: 'عن المنصّة',
      slug: '/about',
      sections: [
        {
          widget: 'hero',
          settings: {
            title: 'إحنا [مين]؟',
            subtitle: 'منصّة تعليمية بتوصّل الخبرة العملية لأي حد عايز يتعلّم.',
            align: 'center',
          },
          blocks: [],
        },
        {
          widget: 'rich-text',
          settings: {
            body:
              'بدأنا بفكرة بسيطة: إن التعليم الحقيقي بيجي من ناس شغّالة في المجال فعلًا، مش من كتب نظرية.\n\nكل كورس عندنا بيتبني حوالين مشروع حقيقي، والطالب بيخرج بشغل يقدر يعرضه — مش بشهادة حضور.',
          },
          blocks: [],
        },
        {
          widget: 'steps',
          settings: { eyebrow: 'الطريق', title: 'إزاي [تبدأ] معانا' },
          blocks: [
            {
              type: 'step',
              settings: { title: 'اعمل حساب', text: 'التسجيل بياخد أقل من دقيقة.' },
            },
            {
              type: 'step',
              settings: { title: 'اختار كورسك', text: 'تصفّح واختار اللي يناسب مستواك.' },
            },
            {
              type: 'step',
              settings: { title: 'ابدأ المذاكرة', text: 'الدروس متاحة فورًا بعد الاشتراك.' },
            },
          ],
        },
      ],
    },
    {
      key: 'contact',
      title: 'تواصل معنا',
      slug: '/contact',
      sections: [
        {
          widget: 'hero',
          settings: {
            title: 'تواصل [معنا]',
            subtitle: 'يسعدنا الردّ على أسئلتك واستفساراتك — تجد طرق التواصل معنا بالأسفل.',
            align: 'center',
          },
          blocks: [],
        },
        {
          widget: 'contact',
          settings: { title: 'طرق التواصل' },
          blocks: [],
        },
      ],
    },
    {
      key: ACCOUNT_PAGE_KEY,
      title: 'الدخول',
      slug: ACCOUNT_PAGE_SLUG,
      sections: [
        {
          widget: 'auth-form',
          settings: {
            variant: 'split',
            title: 'ادخل على حسابك',
            subtitle: 'هنبعتلك رمزًا على بريدك — من غير كلمة سر.',
            codeTitle: 'اكتب الرمز',
            submitLabel: 'ابعتلي الرمز',
            accent: 'primary',
            align: 'center',
            askName: true,
            hint: 'الرمز صالح ٥ دقايق. مش لاقيه؟ بصّ في السبام.',
          },
          blocks: [],
        },
      ],
    },
    ...BLOG_TEMPLATE_PAGES,
  ],
};
