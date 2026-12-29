import { ACCOUNT_PAGE_KEY, DEFAULT_LAYOUT_KEY, DEFAULT_LAYOUT_VERSION, HOME_PAGE_KEY } from 'src/shared/constants';
import { ACCOUNT_PAGE_SLUG } from '@academyos/constants';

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
  title: { type: 'text', label: 'العنوان', required },
  subtitle: { type: 'textarea', label: 'النص التعريفي' },
});

const button = (labelText = 'نص الزر') => ({
  buttonLabel: { type: 'text', label: labelText },
  buttonHref: { type: 'url', label: 'رابط الزر' },
});

const columns = (fallback: number) => ({
  columns: {
    type: 'select',
    label: 'عدد الأعمدة',
    options: [2, 3, 4],
    default: fallback,
  },
});

const background = {
  background: {
    type: 'select',
    label: 'الخلفية',
    options: ['default', 'surface', 'primary'],
    optionLabels: { default: 'عادية', surface: 'رمادية', primary: 'اللون الأساسي' },
    default: 'default',
  },
};

export const ACADEMY_V2 = {
  key: 'academy-classic',
  layoutKey: DEFAULT_LAYOUT_KEY,
  layoutVersion: DEFAULT_LAYOUT_VERSION,

  designTokens: {
    colors: {
      primary: '#0e6f68',
      onPrimary: '#ffffff',
      bg: '#ffffff',
      surface: '#f5f8f8',
      ink: '#14232b',
      muted: '#5b6f78',
      line: '#e0e8e8',
    },
    fonts: { body: 'plex-arabic', heading: 'plex-arabic' },
    radii: { sm: '8px', md: '14px', lg: '24px' },
    spacing: { section: '72px', gutter: '20px' },
  },
  settingsSchema: {
    colors: {
      primary: { type: 'color', label: 'اللون الأساسي' },
      surface: { type: 'color', label: 'لون الخلفية الثانوية' },
      ink: { type: 'color', label: 'لون النص' },
    },
    fonts: {
      body: {
        type: 'select',
        label: 'خط النص',
        options: FONT_KEYS,
        optionLabels: FONT_LABELS,
        default: 'plex-arabic',
      },
      heading: {
        type: 'select',
        label: 'خط العناوين',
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
      icon: 'layout-top',
      maxInstances: 1,
      settingsSchema: {
        badge: { type: 'text', label: 'شارة علوية' },
        title: { type: 'text', label: 'العنوان', required: true },
        subtitle: { type: 'textarea', label: 'النص التعريفي' },
        ...button('نص الزر الأساسي'),
        secondaryLabel: { type: 'text', label: 'نص الزر الثانوي' },
        secondaryHref: { type: 'url', label: 'رابط الزر الثانوي' },
        image: { type: 'media', label: 'صورة الواجهة' },
        align: {
          type: 'select',
          label: 'المحاذاة',
          options: ['start', 'center'],
          optionLabels: { start: 'بداية السطر', center: 'وسط' },
          default: 'start',
        },
      },
      blockSchemas: {},
    },
    {
      key: 'banner',
      name: 'شريط إعلان',
      icon: 'speaker',
      maxInstances: 1,
      settingsSchema: {
        text: { type: 'text', label: 'النص', required: true },
        linkLabel: { type: 'text', label: 'نص الرابط' },
        linkHref: { type: 'url', label: 'الرابط' },
        tone: {
          type: 'select',
          label: 'اللون',
          options: ['primary', 'neutral'],
          optionLabels: { primary: 'اللون الأساسي', neutral: 'داكن' },
          default: 'primary',
        },
      },
      blockSchemas: {},
    },
    {
      key: 'stats',
      name: 'أرقام',
      icon: 'chart',
      maxInstances: null,
      settingsSchema: { ...heading(), ...background },
      blockSchemas: {
        stat: {
          name: 'رقم',
          settingsSchema: {
            value: { type: 'text', label: 'الرقم', required: true },
            label: { type: 'text', label: 'الوصف', required: true },
          },
        },
      },
    },
    {
      key: 'features',
      name: 'المميزات',
      icon: 'grid',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(3), ...background },
      blockSchemas: {
        feature: {
          name: 'ميزة',
          settingsSchema: {
            title: { type: 'text', label: 'العنوان', required: true },
            text: { type: 'textarea', label: 'الوصف' },
            icon: { type: 'media', label: 'أيقونة' },
          },
        },
      },
    },
    {
      key: 'courses',
      name: 'الكورسات',
      icon: 'book',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        ...columns(3),
        ...button('نص زر «الكل»'),
        ...background,
      },
      blockSchemas: {
        course: {
          name: 'كورس',
          settingsSchema: {
            title: { type: 'text', label: 'اسم الكورس', required: true },
            description: { type: 'textarea', label: 'الوصف' },
            image: { type: 'media', label: 'صورة الكورس' },
            instructor: { type: 'text', label: 'المدرّس' },
            duration: { type: 'text', label: 'المدة' },
            lessons: { type: 'number', label: 'عدد الدروس' },
            level: {
              type: 'select',
              label: 'المستوى',
              options: ['مبتدئ', 'متوسط', 'متقدّم'],
            },
            price: { type: 'text', label: 'السعر' },
            badge: { type: 'text', label: 'شارة (جديد · الأكثر طلبًا)' },
            href: { type: 'url', label: 'رابط الكورس' },
          },
        },
      },
    },
    {
      key: 'instructors',
      name: 'المدرّسون',
      icon: 'users',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(3), ...background },
      blockSchemas: {
        instructor: {
          name: 'مدرّس',
          settingsSchema: {
            name: { type: 'text', label: 'الاسم', required: true },
            role: { type: 'text', label: 'التخصّص' },
            bio: { type: 'textarea', label: 'نبذة' },
            photo: { type: 'media', label: 'الصورة' },
            href: { type: 'url', label: 'رابط الملف' },
          },
        },
      },
    },
    {
      key: 'testimonials',
      name: 'آراء الطلاب',
      icon: 'quote',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(3), ...background },
      blockSchemas: {
        testimonial: {
          name: 'رأي',
          settingsSchema: {
            quote: { type: 'textarea', label: 'الرأي', required: true },
            name: { type: 'text', label: 'الاسم', required: true },
            role: { type: 'text', label: 'الصفة' },
            photo: { type: 'media', label: 'الصورة' },
            rating: { type: 'number', label: 'التقييم من ٥' },
          },
        },
      },
    },
    {
      key: 'steps',
      name: 'خطوات البدء',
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
      settingsSchema: { ...heading(), ...columns(3), ...background },
      blockSchemas: {
        plan: {
          name: 'باقة',
          settingsSchema: {
            name: { type: 'text', label: 'اسم الباقة', required: true },
            price: { type: 'text', label: 'السعر', required: true },
            period: { type: 'text', label: 'المدة (شهريًا · سنويًا)' },
            description: { type: 'textarea', label: 'الوصف' },
            features: { type: 'textarea', label: 'المميزات — سطر لكل واحدة' },
            featured: { type: 'boolean', label: 'باقة مميّزة', default: false },
            buttonLabel: { type: 'text', label: 'نص الزر' },
            buttonHref: { type: 'url', label: 'رابط الزر' },
          },
        },
      },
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
            answer: { type: 'textarea', label: 'الإجابة', required: true },
          },
        },
      },
    },
    {
      key: 'gallery',
      name: 'معرض الصور',
      icon: 'images',
      maxInstances: null,
      settingsSchema: { ...heading(), ...columns(3), ...background },
      blockSchemas: {
        image: {
          name: 'صورة',
          settingsSchema: {
            image: { type: 'media', label: 'الصورة', required: true },
            caption: { type: 'text', label: 'التعليق' },
          },
        },
      },
    },
    {
      key: 'video',
      name: 'فيديو',
      icon: 'play',
      maxInstances: null,
      settingsSchema: {
        ...heading(),
        url: { type: 'url', label: 'رابط الفيديو (YouTube · Vimeo)', required: true },
        poster: { type: 'media', label: 'صورة الغلاف' },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'logos',
      name: 'شركاء ومعتمدون',
      icon: 'badge',
      maxInstances: null,
      settingsSchema: { ...heading(), ...background },
      blockSchemas: {
        logo: {
          name: 'شعار',
          settingsSchema: {
            image: { type: 'media', label: 'الشعار', required: true },
            name: { type: 'text', label: 'الاسم' },
            href: { type: 'url', label: 'الرابط' },
          },
        },
      },
    },
    {
      key: 'rich-text',
      name: 'نص',
      icon: 'text',
      maxInstances: null,
      settingsSchema: {
        title: { type: 'text', label: 'العنوان' },
        body: { type: 'textarea', label: 'النص' },
        align: {
          type: 'select',
          label: 'المحاذاة',
          options: ['start', 'center'],
          optionLabels: { start: 'بداية السطر', center: 'وسط' },
          default: 'start',
        },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'contact',
      name: 'تواصل معنا',
      icon: 'mail',
      maxInstances: 1,
      settingsSchema: {
        ...heading(),
        email: { type: 'text', label: 'البريد' },
        phone: { type: 'text', label: 'الهاتف' },
        address: { type: 'textarea', label: 'العنوان' },
        whatsapp: { type: 'url', label: 'رابط واتساب' },
        mapUrl: { type: 'url', label: 'رابط الخريطة' },
        ...background,
      },
      blockSchemas: {},
    },
    {
      key: 'cta',
      name: 'دعوة للتسجيل',
      icon: 'megaphone',
      maxInstances: null,
      settingsSchema: {
        title: { type: 'text', label: 'العنوان', required: true },
        subtitle: { type: 'textarea', label: 'النص الفرعي' },
        ...button(),
        tone: {
          type: 'select',
          label: 'اللون',
          options: ['primary', 'surface'],
          optionLabels: { primary: 'اللون الأساسي', surface: 'رمادية' },
          default: 'primary',
        },
      },
      blockSchemas: {},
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
          optionLabels: {
            primary: 'اللون الأساسي',
            surface: 'فاتح',
            ink: 'غامق',
          },
          default: 'primary',
        },
        align: {
          type: 'select',
          label: 'محاذاة النص',
          options: ['center', 'start'],
          optionLabels: { center: 'في النص', start: 'من الجنب' },
          default: 'center',
        },
        askName: {
          type: 'boolean',
          label: 'اسأل عن الاسم لأول مرّة',
          default: true,
        },
        hint: { type: 'text', label: 'ملاحظة تحت الفورم' },
      },
      blockSchemas: {},
    },
  ],
  pages: [
    {
      key: HOME_PAGE_KEY,
      title: 'الرئيسية',
      slug: '/',
      sections: [
        {
          widget: 'hero',
          settings: {
            badge: 'التسجيل مفتوح',
            title: 'ابدأ رحلتك التعليمية',
            subtitle: 'كورسات ودروس من نخبة المعلّمين، في أي وقت ومن أي مكان.',
            buttonLabel: 'تصفّح الكورسات',
            buttonHref: '/courses',
            secondaryLabel: 'اعرف أكتر',
            secondaryHref: '/about',
            align: 'start',
          },
          blocks: [],
        },
        {
          widget: 'stats',
          settings: { background: 'surface' },
          blocks: [
            { type: 'stat', settings: { value: '+٤٠', label: 'كورس' } },
            { type: 'stat', settings: { value: '+١٢', label: 'مدرّس' } },
            { type: 'stat', settings: { value: '+٢٥٠٠', label: 'طالب' } },
            { type: 'stat', settings: { value: '٪٩٤', label: 'نسبة الإتمام' } },
          ],
        },
        {
          widget: 'features',
          settings: { title: 'ليه منصتنا؟', columns: 3 },
          blocks: [
            {
              type: 'feature',
              settings: {
                title: 'تعلّم في وقتك',
                text: 'الدروس متاحة طول الوقت — ذاكر لما يناسبك.',
              },
            },
            {
              type: 'feature',
              settings: {
                title: 'متابعة مستمرة',
                text: 'تقارير تقدّمك في كل كورس أول بأول.',
              },
            },
            {
              type: 'feature',
              settings: {
                title: 'شهادات معتمدة',
                text: 'شهادة إتمام لكل كورس تخلّصه.',
              },
            },
          ],
        },
        {
          widget: 'courses',
          settings: {
            title: 'كورسات مختارة',
            subtitle: 'ابدأ من اللي يناسب مستواك.',
            columns: 3,
            buttonLabel: 'كل الكورسات',
            buttonHref: '/courses',
            background: 'surface',
          },
          blocks: [
            {
              type: 'course',
              settings: {
                title: 'أساسيات الرياضيات',
                description: 'من الصفر لحد إتقان الأساسيات المطلوبة للثانوية.',
                instructor: 'أ. محمد سيد',
                duration: '١٢ ساعة',
                lessons: 24,
                level: 'مبتدئ',
                price: '٤٥٠ ج.م',
                badge: 'الأكثر طلبًا',
                href: '/courses/math-basics',
              },
            },
            {
              type: 'course',
              settings: {
                title: 'الفيزياء التطبيقية',
                description: 'شرح مبسّط بتجارب عملية وحل مسائل.',
                instructor: 'د. هالة فؤاد',
                duration: '١٨ ساعة',
                lessons: 32,
                level: 'متوسط',
                price: '٦٠٠ ج.م',
                href: '/courses/physics',
              },
            },
            {
              type: 'course',
              settings: {
                title: 'اللغة الإنجليزية للمحادثة',
                description: 'تمارين نطق ومحادثة مباشرة كل أسبوع.',
                instructor: 'أ. سارة منير',
                duration: '٢٠ ساعة',
                lessons: 40,
                level: 'مبتدئ',
                price: '٥٠٠ ج.م',
                badge: 'جديد',
                href: '/courses/english',
              },
            },
          ],
        },
        {
          widget: 'instructors',
          settings: { title: 'المدرّسون', columns: 3 },
          blocks: [
            {
              type: 'instructor',
              settings: {
                name: 'أ. محمد سيد',
                role: 'رياضيات',
                bio: '١٥ سنة خبرة في تدريس الثانوية العامة.',
              },
            },
            {
              type: 'instructor',
              settings: {
                name: 'د. هالة فؤاد',
                role: 'فيزياء',
                bio: 'دكتوراه في الفيزياء التطبيقية وخبرة تدريس جامعي.',
              },
            },
            {
              type: 'instructor',
              settings: {
                name: 'أ. سارة منير',
                role: 'لغة إنجليزية',
                bio: 'معتمدة CELTA ومتخصّصة في مهارات المحادثة.',
              },
            },
          ],
        },
        {
          widget: 'testimonials',
          settings: { title: 'قالوا عننا', columns: 3, background: 'surface' },
          blocks: [
            {
              type: 'testimonial',
              settings: {
                quote: 'الشرح مبسّط والمتابعة ممتازة. درجاتي اتحسّنت في تيرم واحد.',
                name: 'أحمد ع.',
                role: 'الصف الثالث الثانوي',
                rating: 5,
              },
            },
            {
              type: 'testimonial',
              settings: {
                quote: 'أحسن حاجة إني بذاكر في وقتي من غير ما أرتبط بمعاد.',
                name: 'منة ط.',
                role: 'الصف الثاني الثانوي',
                rating: 5,
              },
            },
            {
              type: 'testimonial',
              settings: {
                quote: 'التمارين بعد كل درس بتثبّت المعلومة فعلًا.',
                name: 'يوسف م.',
                role: 'الصف الأول الثانوي',
                rating: 4,
              },
            },
          ],
        },
        {
          widget: 'faq',
          settings: { title: 'أسئلة شائعة' },
          blocks: [
            {
              type: 'question',
              settings: {
                question: 'الكورس متاح لمدة قد إيه؟',
                answer: 'الوصول للكورس مفتوح طول ما حسابك نشط، تقدر ترجع للدروس في أي وقت.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'في شهادة بعد الإتمام؟',
                answer: 'أيوه — بتستلم شهادة إتمام إلكترونية بعد ما تخلّص كل دروس الكورس.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'أقدر أدفع إزاي؟',
                answer: 'بالبطاقة البنكية أو المحافظ الإلكترونية، والدفع بيتم مرة واحدة لكل كورس.',
              },
            },
          ],
        },
        {
          widget: 'cta',
          settings: {
            title: 'جاهز تبدأ؟',
            subtitle: 'سجّل دلوقتي وابدأ أول كورس مجانًا.',
            buttonLabel: 'إنشاء حساب',
            buttonHref: '/register',
            tone: 'primary',
          },
          blocks: [],
        },
      ],
    },

    {
      key: 'about',
      title: 'عن الأكاديمية',
      slug: '/about',
      sections: [
        {
          widget: 'rich-text',
          settings: {
            title: 'عن الأكاديمية',
            body: 'بدأنا بفكرة بسيطة: إن التعليم الكويس يوصل لأي حد، في أي وقت، ومن أي مكان. النهارده بنقدّم كورسات في أكتر من مادة، بشرح مبسّط ومتابعة مستمرة.',
            align: 'start',
          },
          blocks: [],
        },
        {
          widget: 'steps',
          settings: { title: 'إزاي تبدأ؟' },
          blocks: [
            {
              type: 'step',
              settings: { title: 'اعمل حساب', text: 'التسجيل بياخد أقل من دقيقة.' },
            },
            {
              type: 'step',
              settings: { title: 'اختار كورسك', text: 'تصفّح الكورسات واختار اللي يناسب مستواك.' },
            },
            {
              type: 'step',
              settings: { title: 'ابدأ المذاكرة', text: 'الدروس متاحة فورًا بعد الاشتراك.' },
            },
          ],
        },
        {
          widget: 'contact',
          settings: {
            title: 'تواصل معنا',
            subtitle: 'فريقنا موجود للرد على أسئلتك.',
            background: 'surface',
          },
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
            variant: 'card',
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
  ],
};
