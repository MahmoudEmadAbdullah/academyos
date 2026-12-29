import { AdminScope, ClientType, RefreshTransport } from '@academyos/enums';

export const PASSWORD_SALT_ROUNDS = 12;

export const OTP_LENGTH = 5;
export const OTP_TTL_SEC = 5 * 60;
export const OTP_MAX_SENDS = 3;
export const OTP_MAX_VERIFY_ATTEMPTS = 5;
export const OTP_TOKEN_TTL = '10m';

export const AUTH_TOKEN_ISSUER = process.env.AUTH_TOKEN_ISSUER || 'academyos-api';
export const AUTH_TOKEN_AUDIENCE = process.env.AUTH_TOKEN_AUDIENCE || 'academyos-clients';

export const REFRESH_ROTATION_GRACE_MS = 60_000;
export const SESSION_AUDIT_RETENTION_DAYS = 30;
export const SESSION_TOUCH_INTERVAL_MS = 5 * 60_000;
export const SESSION_CACHE_TTL_SEC = 60;

const DAY = 86_400;
const HOUR = 3_600;

export interface ClientTokenPolicy {
  accessTtlSec: number;
  idleTtlSec: number;
  absoluteTtlSec: number;
  refreshTransport: RefreshTransport;
}

export const CLIENT_TOKEN_POLICY: Record<ClientType, ClientTokenPolicy> = {
  [ClientType.USER_APP]: {
    accessTtlSec: 15 * 60,
    idleTtlSec: 60 * DAY,
    absoluteTtlSec: 180 * DAY,
    refreshTransport: RefreshTransport.BODY,
  },
  [ClientType.PLATFORM_WEB]: {
    accessTtlSec: 15 * 60,
    idleTtlSec: 7 * DAY,
    absoluteTtlSec: 30 * DAY,
    refreshTransport: RefreshTransport.COOKIE,
  },
  [ClientType.ADMIN_WEB]: {
    accessTtlSec: 10 * 60,
    idleTtlSec: 8 * HOUR,
    absoluteTtlSec: 1 * DAY,
    refreshTransport: RefreshTransport.COOKIE,
  },
};

export interface AdminScopeEntry {
  scope: AdminScope;
  description: string;
}

export interface AdminScopeDomain {
  title: string;
  description?: string;
  scopes: AdminScopeEntry[];
}

export interface AdminScopeGroup {
  title: string;
  description?: string;
  domains: AdminScopeDomain[];
}

export const ADMIN_SCOPE_GROUPS: AdminScopeGroup[] = [
  {
    title: 'إدارة المستخدمين',
    domains: [
      {
        title: 'المستخدمون',
        scopes: [
          { scope: AdminScope.USERS_READ, description: 'عرض المستخدمين' },
          { scope: AdminScope.USERS_WRITE, description: 'تعديل / حظر المستخدمين' },
        ],
      },
      {
        title: 'إدارة الأدمن',
        scopes: [
          { scope: AdminScope.ADMIN_MANAGEMENT_READ, description: 'عرض الأدوار والمشرفين' },
          { scope: AdminScope.ADMIN_MANAGEMENT_WRITE, description: 'إنشاء الأدوار وتعيين المشرفين' },
        ],
      },
    ],
  },
  {
    title: 'البيانات الأساسية',
    domains: [
      {
        title: 'الدول والمدن والعملات واللغات',
        scopes: [
          { scope: AdminScope.METADATA_READ, description: 'عرض البيانات الأساسية' },
          { scope: AdminScope.METADATA_WRITE, description: 'تعديل البيانات الأساسية' },
        ],
      },
    ],
  },
  {
    title: 'المنصات',
    domains: [
      {
        title: 'المنصات',
        scopes: [
          { scope: AdminScope.PLATFORMS_READ, description: 'عرض المنصات ودوميناتها وأعضائها' },
          { scope: AdminScope.PLATFORMS_WRITE, description: 'تعليق / تفعيل المنصات' },
          { scope: AdminScope.PLATFORMS_IMPERSONATE, description: 'الدخول إلى لوحة منصّة بالنيابة عن مالكها (جلسة دعم مؤقّتة ومسجّلة)' },
        ],
      },
    ],
  },
  {
    title: 'القوالب',
    domains: [
      {
        title: 'معرض القوالب',
        description: 'القوالب التي تختار منها المنصّات',
        scopes: [
          { scope: AdminScope.THEMES_READ, description: 'عرض القوالب ونسخها واستخدامها' },
          { scope: AdminScope.THEMES_WRITE, description: 'إنشاء ونشر القوالب وتحديد الافتراضي' },
        ],
      },
    ],
  },
  {
    title: 'الفوترة',
    domains: [
      {
        title: 'الباقات والاشتراكات والمحافظ',
        description: 'ما يدفعه أصحاب المنصّات لأكاديمي أو إس',
        scopes: [
          { scope: AdminScope.BILLING_READ, description: 'عرض الباقات والاشتراكات وطلبات الشحن والأرصدة' },
          { scope: AdminScope.BILLING_WRITE, description: 'مراجعة التحويلات، تعديل الأرصدة، تفعيل الباقات وتعديلها' },
        ],
      },
      {
        title: 'التسويق بالعمولة',
        description: 'المسوّقون والعمولات على أول اشتراك مدفوع وطلبات السحب',
        scopes: [
          { scope: AdminScope.AFFILIATES_READ, description: 'عرض المسوّقين وإحالاتهم وعمولاتهم وطلبات السحب' },
          { scope: AdminScope.AFFILIATES_WRITE, description: 'إيقاف المسوّقين وتعديل نسبهم ومراجعة الإحالات وإعدادات البرنامج' },
          { scope: AdminScope.AFFILIATES_PAYOUTS, description: 'تأكيد تحويل طلبات السحب أو رفضها' },
        ],
      },
      {
        title: 'الحملات الإعلانية',
        description: 'مصدر كل تسجيل والحملات التي جلبت اشتراكات وتكلفتها',
        scopes: [
          { scope: AdminScope.MARKETING_READ, description: 'عرض تقارير الحملات وسجلّ التسجيلات ومصادرها' },
          { scope: AdminScope.MARKETING_WRITE, description: 'إنشاء الحملات والروابط والمحتوى والجماهير وتسجيل الصرف' },
        ],
      },
      {
        title: 'المبيعات (CRM)',
        description: 'العملاء والمتابعة والصفقات لفريق المبيعات',
        scopes: [
          { scope: AdminScope.CRM_READ, description: 'عرض العملاء المسندين إليه والعملاء غير المسندين' },
          { scope: AdminScope.CRM_WRITE, description: 'تسجيل التواصل والمهام والصفقات على عملائه واستلام عميل غير مسند' },
          { scope: AdminScope.CRM_ASSIGN, description: 'إسناد أي عميل إلى أي عضو في فريق المبيعات' },
          { scope: AdminScope.CRM_TEAM, description: 'الإشراف: كل العملاء والصفقات والتقارير والدمج والأرشفة' },
          { scope: AdminScope.CRM_SETTINGS, description: 'إدارة فريق المبيعات: الأعضاء والسعة والغياب' },
        ],
      },
    ],
  },  {
    title: 'أطلس',
    domains: [
      {
        title: 'المساعد الذكي',
        description: 'استهلاك أطلس ومحادثاته على كل المنصّات',
        scopes: [
          { scope: AdminScope.ATLAS_READ, description: 'عرض الاستهلاك والتكلفة ونصّ محادثات أصحاب المنصّات' },
          { scope: AdminScope.ATLAS_WRITE, description: 'حذف المحادثات وحظر مستخدم أو منصّة من أطلس' },
        ],
      },
    ],
  },
  {
    title: 'الدعم',
    domains: [
      {
        title: 'تواصل معنا',
        description: 'رسائل نموذج التواصل في موقع أكاديمي أو إس ووسائل التواصل المعروضة فيه',
        scopes: [
          { scope: AdminScope.SUPPORT_READ, description: 'عرض رسائل التواصل ووسائل التواصل' },
          { scope: AdminScope.SUPPORT_WRITE, description: 'إدارة وسائل التواصل وتغيير حالة الرسائل وحذفها' },
        ],
      },
      {
        title: 'مجتمع أكاديمي أو إس',
        description: 'أسئلة أصحاب المنصّات ونقاشاتهم، والإشراف عليها',
        scopes: [
          { scope: AdminScope.COMMUNITY_READ, description: 'عرض طابور المراجعة والبلاغات والمحتوى بكل حالاته' },
          { scope: AdminScope.COMMUNITY_WRITE, description: 'الموافقة والرفض والإخفاء والتثبيت والحظر وإدارة الأقسام' },
        ],
      },
    ],
  },
  {
    title: 'محتوى الموقع',
    domains: [
      {
        title: 'الصفحات القانونية',
        description: 'سياسة الخصوصية وشروط الاستخدام في موقع أكاديمي أو إس',
        scopes: [
          { scope: AdminScope.SITE_READ, description: 'عرض الصفحات القانونية' },
          { scope: AdminScope.SITE_WRITE, description: 'تعديل نص الصفحات القانونية' },
        ],
      },
      {
        title: 'المدوّنة',
        description: 'مقالات مدوّنة أكاديمي أو إس على صفحة الهبوط',
        scopes: [
          { scope: AdminScope.BLOG_READ, description: 'عرض مقالات المدوّنة ومسوّداتها' },
          { scope: AdminScope.BLOG_WRITE, description: 'كتابة المقالات ونشرها وإدارة الأقسام والكتّاب' },
        ],
      },
    ],
  },
];

export const STUDENT_MAX_ACTIVE_SESSIONS = 2;

export const IMPERSONATION_TTL_SEC = 30 * 60;
export const IMPERSONATION_CODE_TTL_SEC = 60;
export const IMPERSONATION_REASON_MIN = 5;
export const IMPERSONATION_REASON_MAX = 300;

export const IMPERSONATION_BLOCKED_OPERATIONS: ReadonlySet<string> = new Set([
  'changePassword', 'addIdentifier', 'confirmIdentifier', 'updateProfile', 'createAvatarUpload', 'logoutAll',
  'subscribe', 'setSubscriptionAutoRenew', 'buyQuotaPack', 'createTopUpRequest', 'createTopUpProofUpload', 'cancelTopUpRequest', 'startGatewayPayment',
  'connectWhatsapp', 'disconnectWhatsapp',
  'startMeetingAppConnect', 'disconnectMeetingApp',
  'installPaymentProvider', 'configurePaymentInstallation', 'setPaymentInstallationEnabled', 'uninstallPaymentInstallation', 'refundOrder',
  'createPlatform', 'deletePlatform', 'leavePlatform', 'updatePlatformSubdomain',
  'deleteBlogPosts',
  'collectTuition', 'setTuitionDiscount', 'reverseTuitionPayment', 'closeTuitionCash', 'confirmTuitionCashClose', 'reopenTuitionCashClose', 'remindTuition',
  'createStudentSubscription', 'updateStudentSubscription', 'freezeStudentSubscription', 'unfreezeStudentSubscription', 'cancelStudentSubscription', 'saveTuitionSettings',
  'addGuardianLink',
  'decideGuardianLink',
  'revokeGuardianLink',
  'saveCommunityPost', 'saveCommunityAnswer', 'saveCommunityComment', 'deleteCommunityContent', 'voteCommunity',
  'acceptCommunityAnswer', 'followCommunityPost', 'reportCommunityContent', 'appealCommunityRejection', 'saveCommunityProfile', 'followCommunityMember',
  'saveThemeReview', 'deleteThemeReview',
  'draftTranslations',
  'saveTeamRole', 'deleteTeamRole', 'changeTeamMemberRole', 'removeTeamMember', 'inviteTeamMember', 'revokeTeamInvitation',
  'addTeacher', 'renewTeacherCode', 'acceptStaffCode',
  'markNotificationsRead', 'markAccountNotificationsRead', 'saveNotificationPreferences',
  'joinAffiliate', 'createAffiliateCode', 'setAffiliateCodeActive', 'requestAffiliatePayout', 'cancelAffiliatePayout',
  'requestSalesContact',
]);
