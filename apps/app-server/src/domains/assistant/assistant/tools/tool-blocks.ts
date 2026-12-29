export interface ToolBlock {
  name: string;
  data: Record<string, unknown>;
}

type Result = Record<string, any>;
type Presenter = (result: Result) => ToolBlock | null;

const footer = (
  shown: number,
  pagination?: { totalItems?: number },
): string | undefined => {
  const total = pagination?.totalItems;
  return typeof total === 'number' && total > shown
    ? `عرض ${shown} من ${total}`
    : undefined;
};

const list = (name: string, title: string, key: string): Presenter => {
  return (result) => {
    const items = result[key];
    if (!Array.isArray(items) || items.length === 0) return null;
    return {
      name,
      data: { title, items, footer: footer(items.length, result.pagination) },
    };
  };
};

const TOOL_BLOCKS: Record<string, Presenter> = {
  listCourses: list('courses', 'الكورسات', 'courses'),
  getCourse: (result) =>
    result.course ? { name: 'course', data: result.course } : null,

  listStudents: list('students', 'الطلاب', 'students'),
  getStudentsSummary: (result) => ({
    name: 'students-summary',
    data: { title: 'طلاب المنصّة', ...result },
  }),

  listStudentGroups: list('groups', 'مجموعات الطلاب', 'groups'),
  listJoinCodes: (result) =>
    Array.isArray(result.codes) && result.codes.length
      ? {
          name: 'join-codes',
          data: {
            title: `أكواد ${result.group?.name ?? 'المجموعة'}`,
            items: result.codes,
          },
        }
      : null,
  createJoinCode: (result) =>
    result.code
      ? {
          name: 'join-codes',
          data: { title: 'كود الانضمام الجديد', items: [result.code] },
        }
      : null,

  listOrders: list('orders', 'الطلبات', 'orders'),
  getOrder: (result) =>
    result.order ? { name: 'order', data: result.order } : null,
  getOrdersSummary: (result) => ({
    name: 'orders-summary',
    data: { title: 'المبيعات', ...result },
  }),

  listOffers: list('offers', 'باقات الاشتراك', 'offers'),
  listCoupons: list('coupons', 'كوبونات الخصم', 'coupons'),
  createCoupon: (result) =>
    result.coupon ? { name: 'coupons', data: { title: 'الكوبون الجديد', items: [result.coupon] } } : null,
  setCouponActive: (result) =>
    result.coupon ? { name: 'coupons', data: { title: 'الكوبون', items: [result.coupon] } } : null,
  listAtRiskStudents: (result) =>
    Array.isArray(result.students) && result.students.length
      ? {
          name: 'at-risk',
          data: {
            title: 'طلاب يحتاجون إلى متابعة',
            items: result.students,
            footer: footer(result.students.length, result.pagination),
          },
        }
      : null,
  listAbandonedCheckouts: (result) =>
    Array.isArray(result.checkouts) && result.checkouts.length
      ? {
          name: 'abandoned-checkouts',
          data: {
            title: 'طلبات لم تكتمل',
            items: result.checkouts,
            footer: footer(result.checkouts.length, result.pagination),
          },
        }
      : null,
  listCertificates: list('certificates', 'الشهادات', 'certificates'),

  listMedia: list('media', 'الوسائط', 'items'),
  getMediaUsage: (result) => ({
    name: 'media-usage',
    data: { title: 'مساحة التخزين', ...result },
  }),

  listMenus: list('menus', 'قوائم التنقّل', 'menus'),
  getMenu: (result) =>
    result.menu
      ? {
          name: 'menus',
          data: { title: result.menu.title, items: [result.menu] },
        }
      : null,

  listThemes: list('themes', 'القوالب المثبّتة', 'themes'),
  getPlatformInsight: (result) =>
    result.insight ? { name: 'platform-insight', data: { title: 'تحليل المنصّة', ...result.insight } } : null,
  buildPlatformInsight: (result) =>
    result.insight
      ? { name: 'platform-insight', data: { title: 'تحليل المنصّة', fresh: result.fresh, ...result.insight } }
      : null,
  getPlatformHealth: (result) =>
    result.evaluated ? { name: 'platform-health', data: { title: 'مرحلة المنصّة', ...result } } : null,
  getPlatformAnalytics: (result) => ({
    name: 'analytics-summary',
    data: {
      title: `تحليلات المنصّة · ${ANALYTICS_PERIOD_LABELS[String(result.period)] ?? ''}`.replace(/ · $/, ''),
      ...result,
    },
  }),
};

const ANALYTICS_PERIOD_LABELS: Record<string, string> = {
  '7d': 'آخر ٧ أيام',
  '30d': 'آخر ٣٠ يومًا',
  '90d': 'آخر ٩٠ يومًا',
  mtd: 'من أول الشهر',
  ytd: 'من أول السنة',
};

export function presentToolResult(
  tool: string,
  result: unknown,
): ToolBlock | null {
  const presenter = TOOL_BLOCKS[tool];
  if (!presenter || !result || typeof result !== 'object') return null;
  try {
    return presenter(result as Result);
  } catch {
    return null;
  }
}

const FENCE = '`'.repeat(3);

export const renderToolBlock = (block: ToolBlock): string =>
  `\n${FENCE}${block.name}\n${JSON.stringify(block.data)}\n${FENCE}\n`;

export const SHOWN_NOTE =
  'المستخدم شايف البيانات دي دلوقتي في كارت على الشاشة. ردّك لازم يبقى جملة واحدة قصيرة من غير أي قايمة أو نقط أو «الاسم: ...» أو تواريخ أو أرقام تليفونات أو إيميلات. مثال صح: «ده آخر طالب سجّل عندك 👆». مثال غلط: سرد الاسم والبريد والرقم تاني.';
