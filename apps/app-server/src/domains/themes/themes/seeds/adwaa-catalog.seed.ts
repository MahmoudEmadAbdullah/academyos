import { ACCOUNT_PAGE_KEY, DEFAULT_GROUPS_ORDER, FOOTER_GROUP_KEY, GROUP_SLUG_PREFIX, HEADER_GROUP_KEY, HOME_PAGE_KEY } from 'src/shared/constants';
import { ACADEMY_CATALOG } from './academy-catalog.seed';
import { BLOG_TEMPLATE_PAGES } from './blog-catalog.seed';
import { ACCOUNT_PAGE_SLUG } from '@academyos/constants';
import { ThemePageKind } from '@academyos/enums';

const FONT_KEYS = ['alexandria', 'plex-arabic', 'cairo', 'tajawal', 'almarai', 'noto-kufi', 'readex', 'el-messiri', 'baloo', 'noto-naskh'];

const FONT_LABELS: Record<string, string> = {
  alexandria: 'Alexandria — الإسكندرية',
  'plex-arabic': 'IBM Plex Sans Arabic',
  cairo: 'Cairo — القاهرة',
  tajawal: 'Tajawal — تجوال',
  almarai: 'Almarai — المراعي',
  'noto-kufi': 'Noto Kufi — كوفي',
  readex: 'Readex Pro',
  'el-messiri': 'El Messiri — المسيري',
  baloo: 'Baloo Bhaijaan — بالو',
  'noto-naskh': 'Noto Naskh — نسخ',
};

const MARK_HELP = 'ضع [كلمة] بين قوسين مربّعين لتظهر بالخط الذهبي المائل';

const HERO = {
  key: 'hero',
  name: 'واجهة الترحيب',
  icon: 'sparkle',
  maxInstances: 1,
  settingsSchema: {
    badge: { type: 'text', label: 'شارة صغيرة' },
    title: { type: 'text', label: 'العنوان الرئيسي', required: true, help: MARK_HELP },
    subtitle: { type: 'textarea', label: 'النص التعريفي' },
    buttonLabel: { type: 'text', label: 'الزر الأساسي' },
    buttonHref: { type: 'url', label: 'رابط الزر الأساسي' },
    secondaryLabel: { type: 'text', label: 'الزر الثانوي' },
    secondaryHref: { type: 'url', label: 'رابط الزر الثانوي' },
    note: { type: 'text', label: 'سطر تحت الأزرار', help: 'السعر أو الضمان مثلًا' },

    image: { type: 'media', label: 'الصورة', help: 'صورة طولية لشخص — تظهر بكامل ارتفاع الواجهة' },
    imageKicker: { type: 'text', label: 'سطر فوق الاسم' },
    imageTitle: { type: 'text', label: 'الاسم على الصورة' },
    imageText: { type: 'text', label: 'وصف تحت الاسم' },

    sealTitle: { type: 'text', label: 'البطاقة العليا — العنوان', help: 'اتركه فارغًا لإخفاء البطاقة' },
    sealText: { type: 'text', label: 'البطاقة العليا — الوصف' },
    playingKicker: { type: 'text', label: 'بطاقة التشغيل — سطر علوي' },
    playingTitle: { type: 'text', label: 'بطاقة التشغيل — العنوان', help: 'اتركه فارغًا لإخفاء البطاقة' },

    proofTitle: { type: 'text', label: 'عدد المتعلّمين' },
    proofText: { type: 'text', label: 'وصف العدد' },
    rating: { type: 'number', label: 'التقييم (من ٥)' },
    ratingText: { type: 'text', label: 'وصف التقييم' },

    align: {
      type: 'select',
      label: 'الشكل',
      options: ['split', 'center'],
      optionLabels: { split: 'نص وصورة', center: 'نص في المنتصف' },
      default: 'split',
    },
  },
  blockSchemas: {
    face: {
      name: 'صورة متعلّم',
      settingsSchema: {
        image: { type: 'media', label: 'الصورة', required: true },
        name: { type: 'text', label: 'الاسم', help: 'لا يظهر — يُقرأ لقارئ الشاشة فقط' },
      },
    },
  },
};

const withShowcase = <T extends { key: string; settingsSchema: Record<string, unknown> }>(widget: T): T => {
  const variant = widget.settingsSchema.variant as { options: string[]; optionLabels: Record<string, string> };
  return {
    ...widget,
    settingsSchema: {
      ...widget.settingsSchema,
      variant: {
        ...variant,
        options: ['showcase', ...variant.options],
        optionLabels: { showcase: 'نموذج مع لوحة تعريف', ...variant.optionLabels },
        default: 'showcase',
      },
      showcaseBadge: { type: 'text', label: 'اللوحة — شارة صغيرة' },
      showcaseTitle: { type: 'text', label: 'اللوحة — العنوان', help: MARK_HELP },
      showcaseText: { type: 'textarea', label: 'اللوحة — النص التعريفي' },
      featuredCourse: {
        type: 'courses',
        label: 'الكورس المميّز',
        help: 'اتركه فارغًا ليظهر أحدث كورس منشور.',
        max: 1,
      },
      featureKicker: { type: 'text', label: 'سطر فوق الكورس', help: 'مثل: برنامج الشهر' },
      featureName: { type: 'text', label: 'اسم المدرّب على الصورة' },
      sealTitle: { type: 'text', label: 'الختم — العنوان', help: 'اتركه فارغًا لإخفائه' },
      sealText: { type: 'text', label: 'الختم — الوصف' },
      rating: { type: 'number', label: 'التقييم (من ٥)', help: 'اتركه صفرًا لإخفائه' },
      ratingText: { type: 'text', label: 'وصف التقييم', help: 'مثل: (+١٢ ألف طالب)' },
      proofText: { type: 'text', label: 'سطر الثقة أسفل اللوحة', help: MARK_HELP },
      helpText: { type: 'text', label: 'سطر المساعدة' },
      helpLabel: { type: 'text', label: 'رابط المساعدة — النص' },
      helpHref: { type: 'url', label: 'رابط المساعدة' },
    },
  };
};

const withArt = <T extends { key: string; blockSchemas?: Record<string, unknown> }>(widget: T): T => {
  const feature = (widget.blockSchemas as { feature: { settingsSchema: Record<string, unknown> } }).feature;
  return {
    ...widget,
    blockSchemas: {
      ...widget.blockSchemas,
      feature: {
        ...feature,
        settingsSchema: {
          art: {
            type: 'select',
            label: 'الرسمة',
            options: ['none', 'player', 'seal', 'ring', 'bars'],
            optionLabels: {
              none: 'رقم الخانة أو الأيقونة',
              player: 'مشغّل فيديو',
              seal: 'ختم شهادة',
              ring: 'حلقة تقدّم',
              bars: 'أعمدة',
            },
            default: 'none',
          },
          ...feature.settingsSchema,
        },
      },
    },
  };
};

const widgetCatalog = ACADEMY_CATALOG.widgetCatalog.map((widget) => {
  if (widget.key === 'hero') return HERO;
  if (widget.key === 'features') return withArt(widget);
  if (widget.key === 'auth-form') return withShowcase(widget);
  return widget;
});

const fontSelect = (label: string) => ({
  type: 'select',
  label,
  options: FONT_KEYS,
  optionLabels: FONT_LABELS,
  default: 'alexandria',
});

export const ADWAA_CATALOG = {
  key: 'adwaa',
  name: 'أضواء',
  description: 'قالب داكن بلمسة ذهبية للأكاديميات التي يتصدّرها مدرّبوها: صور كاملة، وبرامج تُعرَض كملصقات.',

  layoutKey: 'adwaa',
  layoutVersion: 'v1',

  designTokens: {
    colors: {
      primary: '#d9ae5f',
      onPrimary: '#1a1305',
      bg: '#08080b',
      surface: '#121218',
      ink: '#f4f1ea',
      muted: '#a8a39a',
      line: '#24242c',
    },
    fonts: { body: 'alexandria', heading: 'alexandria' },
    radii: { sm: '10px', md: '14px', lg: '20px' },
    spacing: { section: '112px', gutter: '24px' },
    shadows: { card: '0 40px 70px -30px rgb(0 0 0 / 90%)' },
  },

  settingsSchema: {
    colors: {
      primary: { type: 'color', label: 'اللون المميّز' },
      onPrimary: { type: 'color', label: 'لون النص فوق المميّز' },
      bg: { type: 'color', label: 'الخلفية' },
      surface: { type: 'color', label: 'خلفية البطاقات' },
      ink: { type: 'color', label: 'لون النص' },
      muted: { type: 'color', label: 'النص الثانوي' },
      line: { type: 'color', label: 'الحدود' },
    },
    fonts: {
      heading: fontSelect('خط العناوين'),
      body: fontSelect('خط النص'),
    },
  },

  defaultSettings: {},

  widgetCatalog,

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
            menuAlign: 'start',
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
            description: 'برامج يقدّمها خبراء، بتجربة تعلّم صُمّمت لتُكمل ما بدأته.',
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
            badge: 'التسجيل مفتوح الآن',
            title: 'تعلّم من [الأفضل]، وكن أنت الأفضل.',
            subtitle:
              'برامج يقدّمها خبراء مارسوا ما يدرّسونه: دروس مصوّرة بعناية، وتطبيق عملي، وشهادة تضيفها إلى سيرتك.',
            buttonLabel: 'ابدأ التعلّم الآن',
            buttonHref: '/account/login',
            secondaryLabel: 'تصفّح الكورسات',
            secondaryHref: '/courses',
            note: 'سجّل مجانًا وابدأ أول درس خلال دقيقتين',
            image: 'asset://adwaa-2.jpg',
            imageKicker: 'برنامج الشهر',
            imageTitle: 'كريم الشاذلي',
            imageText: 'القيادة واتخاذ القرار',
            sealTitle: 'شهادة إتمام',
            sealText: 'تُصدَر عند إنهاء البرنامج',
            playingKicker: 'يُعرض الآن',
            playingTitle: 'كيف تتّخذ قرارًا تحت الضغط',
            proofTitle: 'أكثر من ١٢٬٤٠٠ متعلّم',
            proofText: 'انضمّوا خلال العام الماضي',
            rating: 4.9,
            ratingText: 'متوسط تقييم البرامج',
            align: 'split',
          },
          blocks: ['adwaa-5', 'adwaa-4', 'adwaa-9', 'adwaa-8'].map((name) => ({
            type: 'face',
            settings: { image: `asset://${name}.jpg` },
          })),
        },
        {
          widget: 'logos',
          settings: { title: 'يتعلّم معنا موظّفو' },
          blocks: [
            'NORTHWIND',
            'Almasa Group',
            'Orbit',
            'DELTA BANK',
            'Sahara Labs',
            'Noor',
            'MERIDIAN',
            'Zenith',
          ].map((name) => ({ type: 'logo', settings: { name } })),
        },
        {
          widget: 'stats',
          settings: { columns: '4' },
          blocks: [
            { type: 'stat', settings: { value: '+١٢٬٤٠٠', label: 'متعلّم نشط' } },
            { type: 'stat', settings: { value: '١٤٠', label: 'برنامجًا تدريبيًّا' } },
            { type: 'stat', settings: { value: '٩٤٪', label: 'يُكملون برنامجهم' } },
            { type: 'stat', settings: { value: '٤٫٩', label: 'متوسط التقييم' } },
          ],
        },
        {
          widget: 'courses',
          settings: {
            source: 'auto',
            eyebrow: 'المميّز هذا الأسبوع',
            title: 'برامج تُشاهَد [كالأفلام]',
            subtitle: 'كل برنامج مُعدّ ليُتابَع من أوله إلى آخره — لا محاضرات مسجَّلة على عجل.',
            buttonLabel: 'كل الكورسات',
            buttonHref: '/courses',
            layout: 'grid',
            columns: '4',
          },
          blocks: [
            {
              type: 'course',
              settings: {
                title: 'إدارة الفرق عالية الأداء',
                image: 'asset://adwaa-1.jpg',
                instructor: 'طارق منصور',
                level: 'الإدارة',
                duration: '٦ ساعات',
                lessons: 24,
                rating: 4.9,
                price: '٩٩٠ جنيهًا',
                badge: 'الأكثر طلبًا',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                title: 'بناء العلامة التجارية الشخصية',
                image: 'asset://adwaa-3.jpg',
                instructor: 'سلمى الحسيني',
                level: 'التسويق',
                duration: '٤ ساعات',
                lessons: 16,
                rating: 4.8,
                price: '٧٥٠ جنيهًا',
                badge: 'جديد',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                title: 'من الفكرة إلى أول عميل',
                image: 'asset://adwaa-10.jpg',
                instructor: 'يوسف عبد الرحمن',
                level: 'ريادة الأعمال',
                duration: '٨ ساعات',
                lessons: 30,
                rating: 4.9,
                price: '١٬٢٠٠ جنيه',
                href: '/courses',
              },
            },
            {
              type: 'course',
              settings: {
                title: 'فنّ العرض والإقناع',
                image: 'asset://adwaa-7.jpg',
                instructor: 'نور الهدى سالم',
                level: 'المهارات',
                duration: '٥ ساعات',
                lessons: 20,
                rating: 4.7,
                price: '٦٩٠ جنيهًا',
                href: '/courses',
              },
            },
          ],
        },
        {
          widget: 'features',
          settings: {
            eyebrow: 'لماذا نحن',
            title: 'تجربة تعلّم [تليق] بوقتك',
            subtitle: 'كل تفصيلة صُمّمت لتُكمل ما بدأته: من مشغّل الدروس إلى الشهادة.',
            align: 'center',
          },
          blocks: [
            {
              type: 'feature',
              settings: {
                art: 'player',
                title: 'مشغّل يتذكّر أين توقّفت',
                text: 'تُكمل الدرس من حيث انتهيت، من أي جهاز.',
              },
            },
            {
              type: 'feature',
              settings: {
                art: 'seal',
                title: 'شهادة إتمام',
                text: 'تُصدَر عند إنهاء كل دروس البرنامج.',
              },
            },
            {
              type: 'feature',
              settings: {
                art: 'ring',
                title: 'تقدّمك أمامك',
                text: 'تعرف دائمًا ما أنجزته وما بقي لك.',
              },
            },
            {
              type: 'feature',
              settings: {
                art: 'bars',
                title: 'تدريب يومي قصير',
                text: 'أسئلة تثبّت ما تعلّمته في دقائق.',
              },
            },
            {
              type: 'feature',
              settings: {
                title: 'محتوى محميّ',
                text: 'بثّ مشفَّر وعلامة مائية برقم كل متعلّم.',
              },
            },
          ],
        },
        {
          widget: 'instructors',
          settings: {
            eyebrow: 'المدرّبون',
            title: 'خبراء [مارسوا] ما يدرّسونه',
          },
          blocks: [
            { type: 'instructor', settings: { name: 'طارق منصور', role: 'مدير تنفيذي سابق', image: 'asset://adwaa-1.jpg' } },
            { type: 'instructor', settings: { name: 'سلمى الحسيني', role: 'مستشارة تسويق', image: 'asset://adwaa-3.jpg' } },
            { type: 'instructor', settings: { name: 'عمر فاروق', role: 'مؤسّس شركتين ناشئتين', image: 'asset://adwaa-4.jpg' } },
            { type: 'instructor', settings: { name: 'ليلى إبراهيم', role: 'خبيرة تجربة العملاء', image: 'asset://adwaa-9.jpg' } },
            { type: 'instructor', settings: { name: 'د. حسن البنّا', role: 'أستاذ الاقتصاد السلوكي', image: 'asset://adwaa-8.jpg' } },
          ],
        },
        {
          widget: 'testimonials',
          settings: {
            eyebrow: 'آراء المتعلّمين',
            title: 'قالوا بعد [أن أكملوا]',
            columns: '3',
          },
          blocks: [
            {
              type: 'quote',
              settings: {
                featured: true,
                text: 'أكملت برنامج القيادة في ثلاثة أسابيع، وطبّقت أول درس في اجتماع اليوم التالي. لم أشعر للحظة أنني أشاهد محاضرة.',
                name: 'مريم عبد الله',
                role: 'مديرة مشاريع',
                image: 'asset://adwaa-5.jpg',
              },
            },
            {
              type: 'quote',
              settings: {
                text: 'الجودة مختلفة فعلًا، والتدريب اليومي جعلني أتذكّر ما شاهدته.',
                name: 'أحمد سامي',
                role: 'رائد أعمال',
                image: 'asset://adwaa-4.jpg',
              },
            },
            {
              type: 'quote',
              settings: {
                text: 'أضفت الشهادة إلى حسابي المهني، وسُئلت عنها في أول مقابلة.',
                name: 'هبة مصطفى',
                role: 'محلّلة بيانات',
                image: 'asset://adwaa-9.jpg',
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
          widget: 'faq',
          settings: {
            title: 'كل ما تريد [معرفته]',
            subtitle: 'لم تجد إجابتك؟ راسلنا وسنردّ عليك في أقرب وقت.',
          },
          blocks: [
            {
              type: 'question',
              settings: {
                question: 'هل أحتاج إلى خبرة سابقة؟',
                answer: 'لا. كل برنامج يوضّح مستواه في صفحته، وأغلب البرامج تبدأ من الأساسيات ثم تتدرّج.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'هل أستطيع المشاهدة من الهاتف؟',
                answer: 'نعم، من أي جهاز ومتصفّح، ويُحفَظ موضع توقّفك تلقائيًّا لتكمل من حيث انتهيت.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'كيف أحصل على الشهادة؟',
                answer: 'تُصدَر تلقائيًّا عند إتمام كل دروس البرنامج.',
              },
            },
            {
              type: 'question',
              settings: {
                question: 'ما طرق الدفع المتاحة؟',
                answer: 'تظهر الطرق المتاحة في صفحة الدفع قبل تأكيد الطلب.',
              },
            },
          ],
        },
        {
          widget: 'cta',
          settings: {
            eyebrow: 'ابدأ اليوم',
            title: 'أول درس لك [ينتظرك] الآن.',
            subtitle: 'أنشئ حسابك وابدأ برنامجك خلال دقيقتين.',
            buttonLabel: 'ابدأ التعلّم الآن',
            buttonHref: '/account/login',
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
            badge: 'من نحن',
            title: 'نصنع برامج [تستحقّ] وقتك',
            subtitle: 'نؤمن بأن التعلّم الحقيقي يأتي ممّن مارسوا المجال، وبأن جودة التجربة هي ما يجعلك تُكمل.',
            align: 'center',
          },
          blocks: [],
        },
        {
          widget: 'rich-text',
          settings: {
            body:
              'بدأنا بفكرة بسيطة: أن يتعلّم كل شخص من خبير مارس ما يدرّسه، لا من كتاب نظري.\n\nكل برنامج عندنا يُبنى حول تطبيق عملي، ويخرج منه المتعلّم بما يستطيع عرضه — لا بشهادة حضور فقط.',
          },
          blocks: [],
        },
        {
          widget: 'steps',
          settings: { eyebrow: 'الطريق', title: 'كيف [تبدأ] معنا' },
          blocks: [
            { type: 'step', settings: { title: 'أنشئ حسابك', text: 'التسجيل يستغرق أقل من دقيقة.' } },
            { type: 'step', settings: { title: 'اختر برنامجك', text: 'تصفّح البرامج واختر ما يناسب مستواك.' } },
            { type: 'step', settings: { title: 'ابدأ التعلّم', text: 'الدروس متاحة فور الاشتراك.' } },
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
            badge: 'نحن هنا لمساعدتك',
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
            variant: 'showcase',
            title: 'سجّل الدخول إلى حسابك',
            subtitle: 'سنرسل رمزًا إلى بريدك الإلكتروني — دون كلمة مرور.',
            codeTitle: 'أدخل الرمز',
            submitLabel: 'أرسل الرمز',
            accent: 'primary',
            align: 'start',
            askName: true,
            hint: 'الرمز صالح لمدة ٥ دقائق. إن لم يصلك، يُرجى مراجعة البريد غير المرغوب فيه.',
            showcaseBadge: 'التسجيل مفتوح الآن',
            showcaseTitle: 'تعلّم من [الأفضل]، وكن أنت الأفضل.',
            showcaseText: 'برامج يقدّمها خبراء مارسوا ما يدرّسونه: دروس مصوّرة بعناية، وتطبيق عملي تضيفه إلى سيرتك.',
            featuredCourse: [],
            featureKicker: 'الكورس المميّز',
            helpText: 'تواجه صعوبة؟',
            helpLabel: 'تواصل معنا',
            helpHref: '/contact',
          },
          blocks: [],
        },
      ],
    },
    ...BLOG_TEMPLATE_PAGES,
  ],
};
