import { PlatformAction } from '@academyos/enums';

export const MAX_PLATFORMS_PER_OWNER = 10;
export const MAX_DOMAINS_PER_PLATFORM = 5;
export const MAX_LANGUAGES_PER_PLATFORM = 2;
export const DEFAULT_PLATFORM_LOCALE = 'ar';

export const SUBDOMAIN_MIN_LENGTH = 3;
export const SUBDOMAIN_MAX_LENGTH = 63;

export const RESERVED_SUBDOMAINS = new Set<string>([
  'about', 'account', 'accounts', 'admin', 'administrator', 'ads', 'affiliate', 'affiliates', 'agency', 'all', 
  'alpha', 'analytics', 'api', 'apis', 'app', 'applepay', 'apps', 'aramex-app', 'assets', 'auth', 'autoconfig', 'autodiscover', 'bank', 'banking', 'beta', 'billing', 'blog', 'blogs', 'bosta-app', 'build', 
  'cache', 'campaign', 'campaigns', 'careers', 'cart', 'cash', 'cd', 'cdn', 'charities', 'charity', 'checkout', 
  'ci', 'community', 'console', 'contact', 'control', 'core', 'cpanel', 'cron', 'customer', 'customers', 
  'dashboard', 'database', 'db', 'default', 'demo', 'deploy', 'dev', 'develop', 'developer', 'developers', 
  'development', 'dkim', 'dmarc', 'dns', 'doc', 'docs', 'documentation', 'donate', 'donation', 'donations', 
  'download', 'downloads', 'email', 'error', 'events', 'fawry', 'file', 'files', 'finance', 'financial', 
  'forum', 'ftp', 'fund', 'funding', 'funds', 'gateway', 'git', 'github', 'gitlab', 'google-sheets', 
  'google-tag', 'gov', 'government', 'grafana', 'gtm', 'gw', 'health', 'help', 'helpdesk', 'host', 'hyperpay', 
  'image', 'images', 'imap', 'img', 'internal', 'invoice', 'invoices', 'jenkins', 'jobs', 'kashier', 
  'kashier-app', 'kibana', 'landing', 'legal', 'local', 'localhost', 'log', 'login', 'logout', 'logs', 'mada', 
  'mail', 'main', 'market', 'marketplace', 'mastercard', 'me', 'media', 'merchant', 'merchants', 
  'meta-pixel', 'metrics', 'ministry', 'money', 'mongo', 'monitor', 'monitoring', 'moyasar', 'moyasser', 
  'moyasser-app', 'mx', 'my', 'mylerz-app', 'news', 'ngo', 'none', 'notification', 'notifications', 'ns', 
  'ns1', 'ns2', 'ns3', 'null', 'oauth', 'official', 'order', 'orders', 'panel', 'partner', 'partners', 
  'password', 'pay', 'payment', 'payments', 'paymob', 'paypal', 'paypal-app', 'phpmyadmin', 
  'pinterest-tag', 'pixel', 'pixels', 'plan', 'plans', 'platform', 'plesk', 'policies', 'policy', 'pop', 
  'pop3', 'press', 'preview', 'price', 'pricing', 'privacy', 'private', 'prometheus', 'proxy', 'queue', 
  'rabbit', 'rabbitmq', 'realtime', 'redis', 'refund', 'refunds', 'register', 'reseller', 'reset', 'root', 
  'router', 's3', 'sadaqa', 'sadaqah', 'sandbox', 'search', 'secure', 'security', 'seller', 'sellers', 
  'server', 'service', 'services', 'session', 'sftp', 'shop', 'shops', 'signin', 'signup', 'smtp', 
  'snapchat-pixels', 'socket', 'spf', 'ssh', 'ssl', 'sso', 'stage', 'staging', 'static', 'status', 
  'stcpay', 'storage', 'store', 'stores', 'stripe', 'stripe-app', 'subscribe', 'subscription', 'subscriptions', 
  'support', 'system', 'tabarro3', 'tabby', 'tag', 'tags', 'tamara', 'tap', 'terms', 'test', 'testing', 
  'token', 'tracking', 'transfer', 'turbo-app', 'undefined', 'upload', 'uploads', 'user', 'users', 
  'utm-builder', 'vendor', 'vendors', 'verification', 'verified', 'verify', 'visa', 'vpn', 'wallet', 'wallets', 
  'waqf', 'web', 'webdisk', 'webhook', 'webhooks', 'webhooks-app', 'webmail', 'websocket', 'whm', 'worker', 
  'workers', 'ws', 'ww2', 'www', 'x-pixels', 'zakat',
  ...(process.env.RESERVED_SUBDOMAINS_EXTRA ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
]);

export const BRAND_FRAGMENTS = ['academyos'];

export const BLOCKED_SUBDOMAIN_WORDS = new Set<string>([
  'sex', 'sexs', 'nude', 'nudes', 'naked', 'ass', 'asses', 'butt', 'boob', 'boobs', 'tit', 'tits',
  'dick', 'cock', 'cocks', 'pussy', 'vagina', 'penis', 'anal', 'anus', 'cum', 'jizz', 'milf', 'orgy',
  'orgasm', 'horny', 'erotic', 'erotica', 'escort', 'escorts', 'hooker', 'stripper', 'brothel', 'rape',
  'incest', 'fuck', 'fucker', 'fucking', 'shit', 'bitch', 'bastard', 'whore', 'slut', 'sluts',
  'sharmota', 'sharmoota', 'sharmouta', 'sharmot', 'sharmoot', 'kahba', 'ka7ba', 'kos', 'koss', 'kuss',
  'zeb', 'teez', 'tiz', 'khara', 'kharaa', '5ara', 'ars', '3ars', 'manyak', 'manyouk', 'neek', 'nayek',
  'nayk', 'khawal', 'zamel', '3ahera', '3ahra', 'gahba', '2a7ba',
  'weed', 'hashish', 'cocaine', 'heroin', 'opium', 'captagon', 'mdma', 'lsd', 'meth', 'marijuana',
  'cannabis', 'shabu', 'hashesh', 'bango', 'banjo',
  'casino', 'poker', 'gambling', 'betting', 'lottery', 'roulette', 'qimar',
]);

export const BLOCKED_SUBDOMAIN_FRAGMENTS = [
  'porn', 'sexy', 'xxx', 'hentai', 'nsfw', 'onlyfans', 'pornhub', 'xnxx', 'xvideo', 'xhamster',
  'redtube', 'youporn', 'brazzers', 'camgirl', 'blowjob', 'handjob', 'deepthroat', 'gangbang',
  'bukkake', 'creampie', 'prostitut', 'viagra', 'cialis', '1xbet', 'betwinner', 'sex', 'anal',
];

export const SAFE_SUBDOMAIN_FRAGMENTS = [
  'unisex', 'essex', 'sussex', 'middlesex', 'wessex', 'sexton',
  'analytic', 'analysis', 'analyst', 'analog', 'canal', 'banal',
];

export const BLOCKED_BRAND_NAMES = new Set<string>([
  'google', 'gmail', 'youtube', 'facebook', 'instagram', 'whatsapp', 'messenger', 'meta', 'twitter',
  'x-com', 'tiktok', 'snapchat', 'telegram', 'linkedin', 'microsoft', 'outlook', 'hotmail', 'office365',
  'windows', 'xbox', 'apple', 'icloud', 'itunes', 'amazon', 'aws', 'netflix', 'spotify', 'paypal',
  'visa', 'mastercard', 'stripe', 'paymob', 'fawry', 'vodafone', 'orange', 'etisalat', 'we',
  'stcpay', 'mada', 'tabby', 'tamara', 'noon', 'jumia', 'souq', 'talabat', 'uber', 'careem',
  'zoom', 'slack', 'discord', 'github', 'gitlab', 'cloudflare', 'godaddy', 'namecheap',
  'coursera', 'udemy', 'edx', 'khanacademy', 'duolingo', 'classroom', 'moodle', 'canvas',
]);

const envList = (raw?: string): string[] =>
  (raw ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

export const BRAND_FRAGMENTS_EXTRA = envList(process.env.BRAND_FRAGMENTS_EXTRA);
export const BLOCKED_SUBDOMAIN_TERMS_EXTRA = envList(process.env.BLOCKED_SUBDOMAIN_TERMS_EXTRA);

export const DOMAIN_VERIFICATION_TXT_PREFIX = '_academyos-verification';
export const DOMAIN_PATTERN = /^(?!-)([a-z0-9-]{1,63})(?<!-)(\.[a-z0-9-]{1,63})*(\.[a-z]{2,24})$/;
export const DOMAIN_PENDING_TTL_SEC = 7 * 24 * 60 * 60;

export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const TEAM_CODE_TTL_MS = 72 * 60 * 60 * 1000;
export const TEAM_CODE_MAX_FAILURES = 10;
export const MAX_PENDING_INVITATIONS = 50;
export const MAX_PLATFORM_ROLES = 15;

export const PLATFORM_LEGAL_LIMITS = { sections: 30, title: 120, lead: 600, body: 5000, total: 60000 } as const;

export const PLATFORM_ACTIONS_VERSION = 4;

export const LEGACY_ACTION_SPLITS: { version: number; from: PlatformAction; to: PlatformAction[] }[] = [
  {
    version: 2,
    from: PlatformAction.PLATFORM_COURSES_READ,
    to: [PlatformAction.PLATFORM_OFFERS_READ, PlatformAction.PLATFORM_REVIEWS_READ, PlatformAction.PLATFORM_SCHEDULE_READ],
  },
  {
    version: 2,
    from: PlatformAction.PLATFORM_COURSES_WRITE,
    to: [PlatformAction.PLATFORM_OFFERS_WRITE, PlatformAction.PLATFORM_REVIEWS_MODERATE, PlatformAction.PLATFORM_SCHEDULE_WRITE],
  },
  { version: 3, from: PlatformAction.PLATFORM_SETTINGS_READ, to: [PlatformAction.PLATFORM_LEGAL_READ] },
  { version: 3, from: PlatformAction.PLATFORM_SETTINGS_WRITE, to: [PlatformAction.PLATFORM_LEGAL_WRITE] },
  { version: 4, from: PlatformAction.PLATFORM_SCHEDULE_READ, to: [PlatformAction.PLATFORM_ATTENDANCE_READ] },
  { version: 4, from: PlatformAction.PLATFORM_SCHEDULE_WRITE, to: [PlatformAction.PLATFORM_ATTENDANCE_EDIT, PlatformAction.PLATFORM_SCHEDULE_MANAGE] },
  { version: 4, from: PlatformAction.PLATFORM_EXAMS_GRADE, to: [PlatformAction.PLATFORM_EXAMS_RESULTS] },
  { version: 4, from: PlatformAction.PLATFORM_STUDENTS_READ, to: [PlatformAction.PLATFORM_GUARDIAN_REPORTS] },
];

export interface PlatformActionEntry {
  action: PlatformAction;
  description: string;
}

export interface PlatformActionDomain {
  title: string;
  description?: string;
  actions: PlatformActionEntry[];
}

export interface PlatformActionGroup {
  title: string;
  description?: string;
  domains: PlatformActionDomain[];
}

export const PLATFORM_ACTION_GROUPS: PlatformActionGroup[] = [
  {
    title: 'إدارة المنصة',
    domains: [
      {
        title: 'الإعدادات',
        actions: [
          { action: PlatformAction.PLATFORM_SETTINGS_READ, description: 'عرض إعدادات المنصة' },
          { action: PlatformAction.PLATFORM_SETTINGS_WRITE, description: 'تعديل الاسم والشعار والإعدادات' },
        ],
      },
      {
        title: 'الدومينات',
        actions: [
          { action: PlatformAction.PLATFORM_DOMAINS_READ, description: 'عرض الدومينات' },
          { action: PlatformAction.PLATFORM_DOMAINS_WRITE, description: 'إضافة وتفعيل وحذف الدومينات' },
        ],
      },
      {
        title: 'اللغات',
        actions: [
          { action: PlatformAction.PLATFORM_LANGUAGES_READ, description: 'عرض لغات المنصة' },
          { action: PlatformAction.PLATFORM_LANGUAGES_WRITE, description: 'إضافة وإدارة اللغات' },
        ],
      },
      {
        title: 'الصفحات القانونية',
        actions: [
          { action: PlatformAction.PLATFORM_LEGAL_READ, description: 'عرض سياسة الخصوصية والشروط والأحكام' },
          { action: PlatformAction.PLATFORM_LEGAL_WRITE, description: 'تعديل سياسة الخصوصية والشروط والأحكام ونشرها' },
        ],
      },
      {
        title: 'الفريق',
        actions: [
          { action: PlatformAction.PLATFORM_MEMBERS_READ, description: 'عرض الأعضاء' },
          { action: PlatformAction.PLATFORM_MEMBERS_WRITE, description: 'دعوة وإدارة الأعضاء' },
        ],
      },
    ],
  },
  {
    title: 'المحتوى',
    domains: [
      {
        title: 'التصميم والقوالب',
        actions: [
          { action: PlatformAction.PLATFORM_THEME_READ, description: 'عرض القالب وصفحاته' },
          { action: PlatformAction.PLATFORM_THEME_WRITE, description: 'تغيير القالب وتعديل التصميم' },
        ],
      },
      {
        title: 'الكورسات',
        actions: [
          { action: PlatformAction.PLATFORM_COURSES_READ, description: 'عرض الكورسات ودروسها' },
          {
            action: PlatformAction.PLATFORM_COURSES_WRITE,
            description: 'إنشاء وتعديل ونشر الكورسات والدروس',
          },
        ],
      },
      {
        title: 'جدول الحصص',
        actions: [
          { action: PlatformAction.PLATFORM_SCHEDULE_READ, description: 'عرض جدول الحصص المباشرة' },
          { action: PlatformAction.PLATFORM_SCHEDULE_WRITE, description: 'إضافة الحصص وتعديلها وإلغاؤها وتأجيلها وضبط تذكيرها' },
          { action: PlatformAction.PLATFORM_SCHEDULE_MANAGE, description: 'إدارة قوالب الجدول الأسبوعي ونشرها' },
        ],
      },
      {
        title: 'الحضور',
        actions: [
          { action: PlatformAction.PLATFORM_ATTENDANCE_READ, description: 'عرض كشوف الحضور' },
          { action: PlatformAction.PLATFORM_ATTENDANCE_EDIT, description: 'عرض كود الحضور وتعديل الحضور يدويًا' },
        ],
      },
      {
        title: 'رسوم السنتر',
        actions: [
          { action: PlatformAction.PLATFORM_TUITION_COLLECT, description: 'الاستقبال وتحصيل الرسوم وطباعة الإيصالات' },
          { action: PlatformAction.PLATFORM_TUITION_MANAGE, description: 'تحديد الأسعار والخصومات وإلغاء الإيصالات' },
        ],
      },
      {
        title: 'المدوّنة',
        actions: [
          { action: PlatformAction.PLATFORM_BLOG_READ, description: 'عرض مقالات المدوّنة وأقسامها' },
          { action: PlatformAction.PLATFORM_BLOG_WRITE, description: 'كتابة المقالات وتعديل مسوّداتها وإدارة الأقسام والكتّاب' },
          { action: PlatformAction.PLATFORM_BLOG_PUBLISH, description: 'نشر المقالات وجدولتها وإلغاء نشرها وحذفها' },
        ],
      },
      {
        title: 'آراء الطلاب',
        actions: [
          { action: PlatformAction.PLATFORM_REVIEWS_READ, description: 'عرض آراء الطلاب في الكورسات' },
          { action: PlatformAction.PLATFORM_REVIEWS_MODERATE, description: 'إظهار الآراء في صفحة الكورس أو إخفاؤها' },
        ],
      },
      {
        title: 'مكتبة الملفات',
        actions: [
          { action: PlatformAction.PLATFORM_MEDIA_READ, description: 'عرض الملفات' },
          { action: PlatformAction.PLATFORM_MEDIA_WRITE, description: 'رفع وتعديل وحذف الملفات' },
        ],
      },
    ],
  },
  {
    title: 'المدفوعات',
    domains: [
      {
        title: 'الطلبات وطرق الدفع',
        actions: [
          { action: PlatformAction.PLATFORM_PAYMENTS_READ, description: 'عرض الطلبات والمبالغ' },
          { action: PlatformAction.PLATFORM_PAYMENTS_REVIEW, description: 'مراجعة التحويلات اليدوية وقبولها أو رفضها' },
          { action: PlatformAction.PLATFORM_PAYMENTS_WRITE, description: 'تثبيت طرق الدفع وضبط مفاتيحها' },
        ],
      },
      {
        title: 'واتساب',
        actions: [
          { action: PlatformAction.PLATFORM_WHATSAPP_READ, description: 'عرض حالة رقم واتساب المرتبط' },
          { action: PlatformAction.PLATFORM_WHATSAPP_WRITE, description: 'ربط رقم واتساب المنصّة وفصله' },
        ],
      },
      {
        title: 'باقات الاشتراك والكوبونات',
        actions: [
          { action: PlatformAction.PLATFORM_OFFERS_READ, description: 'عرض باقات الاشتراك وكوبونات الخصم' },
          { action: PlatformAction.PLATFORM_OFFERS_WRITE, description: 'تعديل الأسعار والحجز المبكّر وإنشاء كوبونات الخصم' },
        ],
      },
    ],
  },
  {
    title: 'الامتحانات',
    domains: [
      {
        title: 'بنوك الأسئلة والامتحانات',
        actions: [
          { action: PlatformAction.PLATFORM_EXAMS_READ, description: 'عرض البنوك والامتحانات والنتائج' },
          { action: PlatformAction.PLATFORM_EXAMS_WRITE, description: 'إنشاء الأسئلة وتوليد النماذج ونشر الامتحانات' },
          { action: PlatformAction.PLATFORM_EXAMS_GRADE, description: 'تصحيح المقالي وتعديل الدرجات' },
          { action: PlatformAction.PLATFORM_EXAMS_SCAN, description: 'رفع أوراق الامتحانات الورقية' },
          { action: PlatformAction.PLATFORM_EXAMS_RESULTS, description: 'إعلان النتائج وجدولتها وسحبها' },
        ],
      },
    ],
  },
  {
    title: 'المجتمع',
    domains: [
      {
        title: 'مجتمع أكاديمي أو إس',
        actions: [
          { action: PlatformAction.PLATFORM_COMMUNITY_READ, description: 'قراءة أسئلة أصحاب المنصّات ونقاشاتهم في المجتمع' },
          { action: PlatformAction.PLATFORM_COMMUNITY_WRITE, description: 'النشر والإجابة والتصويت في المجتمع' },
        ],
      },
    ],
  },
  {
    title: 'التحليلات',
    domains: [
      {
        title: 'تحليلات المنصّة',
        actions: [
          { action: PlatformAction.PLATFORM_ANALYTICS_READ, description: 'عرض أرقام المنصّة وتحليلها' },
        ],
      },
    ],
  },
  {
    title: 'الطلاب',
    domains: [
      {
        title: 'حسابات الطلاب',
        actions: [
          { action: PlatformAction.PLATFORM_STUDENTS_READ, description: 'عرض الطلاب المسجّلين' },
          {
            action: PlatformAction.PLATFORM_STUDENTS_WRITE,
            description: 'إيقاف حساب طالب أو إعادة تفعيله',
          },
          { action: PlatformAction.PLATFORM_GUARDIAN_LINKS, description: 'اعتماد ربط أولياء الأمور بالطلاب وسحبه' },
          { action: PlatformAction.PLATFORM_GUARDIAN_REPORTS, description: 'عرض سجلّ التقارير اليومية لأولياء الأمور' },
        ],
      },
    ],
  },
];

