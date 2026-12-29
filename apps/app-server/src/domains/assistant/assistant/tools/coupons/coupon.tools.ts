import { randomInt } from 'node:crypto';
import { COUPON_MAX_PERCENT } from 'src/shared/constants';
import type { CouponDocument } from 'src/domains/commerce/coupons/schemas/coupon.schema';
import type { ToolContext, ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text, toMajor } from '../tool.helpers';
import { CouponKind, PlatformAction } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const randomCode = (): string =>
  Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

function statusOf(coupon: CouponDocument): string {
  const now = Date.now();
  if (!coupon.active) return 'coupon_paused';
  if (coupon.startsAt && coupon.startsAt.getTime() > now) return 'coupon_scheduled';
  if (coupon.endsAt && coupon.endsAt.getTime() <= now) return 'coupon_expired';
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return 'coupon_exhausted';
  return 'coupon_live';
}

function toCoupon(coupon: CouponDocument, ctx: ToolContext) {
  const offers = (coupon.offers ?? []) as unknown as { title?: string }[];
  return {
    id: id(coupon._id),
    code: coupon.code,
    kind: coupon.kind,
    value: coupon.kind === CouponKind.PERCENT ? coupon.value : toMajor(coupon.value),
    currency: ctx.currency,
    offers: offers.map((offer) => offer?.title).filter(Boolean),
    uses: Math.max(0, coupon.usedCount ?? 0),
    maxUses: coupon.maxUses ?? null,
    revenue: toMajor(coupon.revenueMinor),
    endsAt: coupon.endsAt ?? null,
    status: statusOf(coupon),
  };
}

export const listCouponsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_OFFERS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listCoupons',
      description:
        'الكوبونات / أكواد الخصم: كل كوبون بقيمته، العروض اللي بيتطبّق عليها، عدد مرّات الاستخدام (الطلبات المدفوعة بس)، المبيعات اللي جابها، تاريخ الانتهاء، وحالته. استخدمها لـ«الكوبونات»، «أكواد الخصم»، «الكوبون كذا اتستعمل كام مرّة»، وقبل إيقاف كوبون عشان تجيب الـid.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const coupons = await ctx.services.findPlatformCoupons.execute(ctx.platformId);
      return { coupons: coupons.slice(0, 25).map((coupon) => toCoupon(coupon, ctx)), pagination: { totalItems: coupons.length } };
    } catch (error) {
      return toolFailure('list_coupons_failed', error);
    }
  },
};

export const createCouponTool: ToolDefinition = {
  write: true,
  feature: 'coupons',
  page: '/courses/coupons',
  requiredActions: [PlatformAction.PLATFORM_OFFERS_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'createCoupon',
      description: `اعمل كوبون / كود خصم جديد: نسبة (percent، من ١ لـ${COUPON_MAX_PERCENT}) أو مبلغ ثابت (fixed، بعملة المنصّة). الكود اختياري — لو المستخدم ماقالش كود بيتولّد واحد. offerIds اختيارية (من listOffers): من غيرها الكوبون على كل العروض. الكوبون بيتطبّق على **عروض** مش على مجموعات طلاب — لو المستخدم طلب كوبونًا «لمجموعة» قوله إن الكوبون أي حد معاه الكود يستعمله، واقترح حدّ استخدام بعدد أفراد المجموعة. كل طالب بيستعمل الكوبون مرّة واحدة. كتابة: محتاجة تأكيد.`,
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: Object.values(CouponKind), description: 'percent = نسبة · fixed = مبلغ ثابت' },
          value: { type: 'number', exclusiveMinimum: 0, description: 'النسبة (٢٠ = ٢٠٪) أو المبلغ بعملة المنصّة (٥٠ = ٥٠ جنيه)' },
          code: { type: 'string', description: 'حروف لاتينية وأرقام، ٣–٢٤ — اختياري' },
          offerIds: { type: 'array', items: { type: 'string' }, description: 'id العروض من listOffers — فاضية = كل العروض' },
          maxUses: { type: 'integer', minimum: 1, description: 'أقصى عدد استخدامات — اختياري' },
          expiresInDays: { type: 'integer', minimum: 1, description: 'ينتهي بعد كام يوم من دلوقتي — اختياري' },
        },
        required: ['kind', 'value'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const kind = Object.values(CouponKind).includes(args.kind as CouponKind) ? (args.kind as CouponKind) : null;
    const raw = Number(args.value);
    if (!kind || !(raw > 0)) return toolError('invalid_coupon', 'نوع الخصم وقيمته مطلوبين');

    const value = kind === CouponKind.PERCENT ? raw : Math.round(raw * 100);
    if (kind === CouponKind.PERCENT && !Number.isInteger(raw)) {
      return toolError('invalid_percent', 'النسبة لازم عدد صحيح');
    }

    const days = args.expiresInDays === undefined ? null : Number(args.expiresInDays);
    if (days !== null && (!Number.isInteger(days) || days < 1)) {
      return toolError('invalid_expiry', 'مدّة الصلاحية لازم يوم واحد على الأقل');
    }

    try {
      const coupon = await ctx.services.saveCoupon.execute(ctx.platformId, null, {
        code: text(args.code) ?? randomCode(),
        kind,
        value,
        offers: Array.isArray(args.offerIds) ? args.offerIds.map(text).filter((v): v is string => Boolean(v)) : [],
        maxUses: args.maxUses === undefined ? null : Number(args.maxUses),
        endsAt: days === null ? null : new Date(Date.now() + days * DAY_MS),
        active: true,
      });
      await coupon.populate({ path: 'offers', select: 'title', match: { deleted: false } });
      return { created: true, coupon: toCoupon(coupon, ctx) };
    } catch (error) {
      return toolFailure('create_coupon_failed', error);
    }
  },
};

export const setCouponActiveTool: ToolDefinition = {
  write: true,
  feature: 'coupons',
  page: '/courses/coupons',
  requiredActions: [PlatformAction.PLATFORM_OFFERS_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'setCouponActive',
      description:
        'وقّف كوبون / شغّل كوبون: الكوبون الموقوف بيترفض في صفحة الدفع، والطلبات اللي اتعملت بيه بتفضل بخصمها. محتاجة id الكوبون من listCoupons. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          couponId: { type: 'string', description: 'id الكوبون من listCoupons' },
          active: { type: 'boolean', description: 'true = تشغيل، false = إيقاف' },
        },
        required: ['couponId', 'active'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const couponId = text(args.couponId);
    if (!couponId || typeof args.active !== 'boolean') return toolError('invalid_args', 'id الكوبون والحالة مطلوبين');

    try {
      const current = (await ctx.services.findPlatformCoupons.execute(ctx.platformId)).find(
        (coupon) => id(coupon._id) === couponId,
      );
      if (!current) return toolError('coupon_not_found', 'الكوبون غير موجود');

      const coupon = await ctx.services.saveCoupon.execute(ctx.platformId, couponId, {
        code: current.code,
        kind: current.kind,
        value: current.value,
        offers: (current.offers as unknown as { _id: unknown }[]).map((offer) => id(offer._id)),
        maxUses: current.maxUses,
        startsAt: current.startsAt,
        endsAt: current.endsAt,
        active: args.active,
      });
      await coupon.populate({ path: 'offers', select: 'title', match: { deleted: false } });
      return { updated: true, coupon: toCoupon(coupon, ctx) };
    } catch (error) {
      return toolFailure('set_coupon_active_failed', error, { couponId });
    }
  },
};
