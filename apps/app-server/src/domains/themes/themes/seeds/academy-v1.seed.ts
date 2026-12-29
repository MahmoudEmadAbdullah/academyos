import { DEFAULT_LAYOUT_KEY, DEFAULT_LAYOUT_VERSION, HOME_PAGE_KEY } from 'src/shared/constants';

export const ACADEMY_V1 = {
  key: 'academy-classic',
  name: 'الأكاديمية',
  description: 'قالب بسيط للمنصات التعليمية — واجهة ترحيب ومميزات ونص ودعوة للتسجيل.',
  previewImage: '/themes/academy-preview.jpg',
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
    fonts: {
      body: '"IBM Plex Sans Arabic", system-ui, sans-serif',
      heading: '"IBM Plex Sans Arabic", system-ui, sans-serif',
    },
    radii: { sm: '8px', md: '14px', lg: '24px' },
    spacing: { section: '72px', gutter: '20px' },
  },

  settingsSchema: {
    colors: {
      primary: { type: 'color', label: 'اللون الأساسي' },
      surface: { type: 'color', label: 'لون الخلفية الثانوية' },
    },
    fonts: {
      body: { type: 'font', label: 'خط النص' },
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
        title: { type: 'text', label: 'العنوان', required: true },
        subtitle: { type: 'textarea', label: 'النص التعريفي' },
        ctaLabel: { type: 'text', label: 'نص الزر' },
        ctaHref: { type: 'url', label: 'رابط الزر' },
        image: { type: 'media', label: 'صورة الواجهة' },
      },
      blockSchemas: {},
    },
    {
      key: 'features',
      name: 'المميزات',
      icon: 'grid',
      maxInstances: null,
      settingsSchema: {
        title: { type: 'text', label: 'العنوان' },
        subtitle: { type: 'text', label: 'النص الفرعي' },
      },
      blockSchemas: {
        feature: {
          name: 'ميزة',
          settingsSchema: {
            title: { type: 'text', label: 'العنوان', required: true },
            text: { type: 'textarea', label: 'الوصف' },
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
        align: { type: 'select', label: 'المحاذاة', options: ['start', 'center'], default: 'start' },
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
        subtitle: { type: 'text', label: 'النص الفرعي' },
        buttonLabel: { type: 'text', label: 'نص الزر' },
        buttonHref: { type: 'url', label: 'رابط الزر' },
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
            title: 'ابدأ رحلتك التعليمية',
            subtitle: 'كورسات ودروس من نخبة المعلّمين، في أي وقت ومن أي مكان.',
            ctaLabel: 'تصفّح الكورسات',
            ctaHref: '/courses',
          },
          blocks: [],
        },
        {
          widget: 'features',
          settings: { title: 'ليه منصتنا؟' },
          blocks: [
            { type: 'feature', settings: { title: 'تعلّم في وقتك', text: 'الدروس متاحة طول الوقت — ذاكر لما يناسبك.' } },
            { type: 'feature', settings: { title: 'متابعة مستمرة', text: 'تقارير تقدّمك في كل كورس أول بأول.' } },
            { type: 'feature', settings: { title: 'شهادات معتمدة', text: 'شهادة إتمام لكل كورس تخلّصه.' } },
          ],
        },
        {
          widget: 'cta',
          settings: {
            title: 'جاهز تبدأ؟',
            subtitle: 'سجّل دلوقتي وابدأ أول كورس مجانًا.',
            buttonLabel: 'إنشاء حساب',
            buttonHref: '/register',
          },
          blocks: [],
        },
      ],
    },
  ],
} as const;
