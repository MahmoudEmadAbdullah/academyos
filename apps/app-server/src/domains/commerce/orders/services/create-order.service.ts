import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ORDER_TTL_MS } from 'src/shared/constants';
import { CheckCourseAccessService, covers } from 'src/domains/courses/access/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services';
import { FindPlatformOfferService, ResolvePlatformCurrencyService } from '../../offers/services';
import { FindPaymentInstallationService, InstallationConfigService } from '../../payment-installations/services';
import { supportsCurrency } from '../../payment-providers/payment-provider.types';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { Order, OrderDocument } from '../schemas/order.schema';
import { generateOrderCode } from '../utils/order-status.util';
import { paymentReturnUrl } from 'src/shared/utils/webhook-url.util';
import { OrderEvents } from 'src/domains/events/events/emitters';
import { QuoteOrderCouponService } from './quote-order-coupon.service';
import { offerPrice } from '../../offers/utils/offer-price.util';
import { CourseStatus, EntitlementScope, OfferScope, OrderStatus } from '@academyos/enums';

export interface CreateOrderInput {
  platform: PlatformDocument;
  platformAccount: string;
  offer: string;
  installation: string;
  coupon?: string | null;
  sourcePost?: string | null;
  student: { fullname: string; email: string | null; phone: string | null };
}

export interface CreateOrderResult {
  order: OrderDocument;
  redirectUrl: string | null;
}

@Injectable()
export class CreateOrderService {
  private readonly logger = new Logger(CreateOrderService.name);
  private readonly apiOrigin: string;

  constructor(
    config: ConfigService,
    @InjectModel(Order.name) private readonly model: Model<OrderDocument>,
    private readonly findPlatformOfferService: FindPlatformOfferService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly installationConfigService: InstallationConfigService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly checkCourseAccessService: CheckCourseAccessService,
    private readonly orderEvents: OrderEvents,
    private readonly quoteOrderCouponService: QuoteOrderCouponService,
  ) {
    this.apiOrigin = config.get<string>('publicApiOrigin') ?? '';
  }

  async execute(input: CreateOrderInput): Promise<CreateOrderResult> {
    const platformId = String(input.platform._id);
    const platformAccount = new Types.ObjectId(input.platformAccount);

    const offer = await this.findPlatformOfferService.execute(platformId, input.offer);
    if (!offer.active) throw new BadRequestException('هذا العرض غير متاح حاليًّا');

    const installation = await this.findPaymentInstallationService.execute(platformId, input.installation);
    if (!installation.enabled || !installation.configured) {
      throw new BadRequestException('طريقة الدفع هذه غير متاحة حاليًّا');
    }
    const provider = getProvider(installation.provider);

    let courseTitle: string | null = null;
    let offered: Types.ObjectId[] = [];
    if (offer.scope === OfferScope.COURSE) {
      const course = await this.findPlatformCourseService.execute(platformId, String(offer.course));
      if (course.status !== CourseStatus.PUBLISHED) throw new BadRequestException('هذا الكورس غير متاح حاليًّا');
      courseTitle = course.title;
      offered = [course._id as Types.ObjectId];
    }

    let bundleCourses: Types.ObjectId[] = [];
    let bundleTitles: string[] = [];
    if (offer.scope === OfferScope.BUNDLE) {
      const found = (
        await Promise.all(
          (offer.courses ?? []).map((id) =>
            this.findPlatformCourseService.execute(platformId, String(id)).catch(() => null),
          ),
        )
      ).filter((course): course is NonNullable<typeof course> => course !== null);

      const published = found.filter((course) => course.status === CourseStatus.PUBLISHED);
      if (!published.length) throw new BadRequestException('هذه الباقة غير متاحة حاليًّا');

      bundleCourses = found.map((course) => course._id as Types.ObjectId);
      bundleTitles = published.map((course) => course.title);
      offered = published.map((course) => course._id as Types.ObjectId);
    }

    await this.assertNotAlreadyCovered(input.platform._id as Types.ObjectId, input.platformAccount, offer.scope, offered);
    await this.assertNothingUnderReview(input.platform._id as Types.ObjectId, platformAccount, offer.scope, [
      ...(offer.course ? [offer.course] : []),
      ...bundleCourses,
    ]);

    const currency = await this.currencyOf(input.platform);
    if (!supportsCurrency(provider, currency)) {
      throw new BadRequestException({
        code: 'CURRENCY_NOT_SUPPORTED',
        message: `${provider.name} لا يقبل ${currency} — يُرجى اختيار طريقة دفع أخرى`,
      });
    }

    const quote = input.coupon?.trim()
      ? await this.quoteOrderCouponService.execute(platformId, input.platformAccount, offer, input.coupon)
      : null;
    const price = offerPrice(offer);
    const amountMinor = quote?.amountMinor ?? price.priceMinor;

    const open = await this.model.findOne({
      platform: input.platform._id,
      platformAccount,
      offer: offer._id,
      installation: installation._id,
      status: OrderStatus.PENDING,
      expiresAt: { $gt: new Date() },
      'snapshot.amountMinor': amountMinor,
      coupon: quote?.coupon._id ?? null,
    });

    const order = open ?? (await this.createWithUniqueCode({
      platform: input.platform._id,
      platformAccount,
      offer: offer._id,
      installation: installation._id,
      provider: installation.provider,
      expiresAt: new Date(Date.now() + ORDER_TTL_MS),
      snapshot: {
        title: offer.title,
        scope: offer.scope,
        course: offer.course,
        courseTitle,
        courses: bundleCourses,
        courseTitles: bundleTitles,
        durationDays: offer.durationDays,
        amountMinor,
        currency,
        couponCode: quote?.coupon.code ?? null,
        discountMinor: quote?.discountMinor ?? 0,
        listPriceMinor: price.earlyEndsAt ? price.listPriceMinor : null,
        sourcePost: input.sourcePost && Types.ObjectId.isValid(input.sourcePost) ? new Types.ObjectId(input.sourcePost) : null,
      },
      coupon: quote?.coupon._id ?? null,
      events: [{ kind: 'created', note: quote ? `${provider.name} · ${quote.coupon.code}` : provider.name }],
    }));

    this.orderEvents.created(order);

    if (!provider.gateway) return { order, redirectUrl: null };

    const back = paymentReturnUrl(this.apiOrigin, String(installation._id), order.code);
    const session = await provider.gateway.createCheckout(
      {
        orderCode: order.code,
        title: order.snapshot.courseTitle ? `${order.snapshot.title} — ${order.snapshot.courseTitle}` : order.snapshot.title,
        returnUrl: back,
        cancelUrl: `${back}&cancelled=1`,
        amountMinor: order.snapshot.amountMinor,
        currency: order.snapshot.currency,
        student: input.student,
      },
      this.installationConfigService.resolve(installation),
    );

    order.providerRef = session.providerRef;
    order.events.push({ at: new Date(), kind: 'checkout', note: session.providerRef, by: null });
    await order.save();

    return { order, redirectUrl: session.redirectUrl };
  }

  private async assertNotAlreadyCovered(
    platform: Types.ObjectId,
    platformAccountId: string,
    scope: OfferScope,
    courses: Types.ObjectId[],
  ): Promise<void> {
    const active = await this.checkCourseAccessService.activeEntitlements(platformAccountId, platform);
    if (!active.length) return;

    const covered =
      scope === OfferScope.ALL
        ? active.some((row) => row.scope === EntitlementScope.ALL)
        : courses.length > 0 && courses.every((course) => active.some((row) => covers(row, course)));

    if (covered) {
      throw new ConflictException({
        code: 'ALREADY_SUBSCRIBED',
        message: 'أنت مشترك بالفعل — يمكنك التجديد عند انتهاء اشتراكك',
      });
    }
  }

  private async assertNothingUnderReview(
    platform: Types.ObjectId,
    platformAccount: Types.ObjectId,
    scope: OfferScope,
    courses: Types.ObjectId[],
  ): Promise<void> {
    const waiting = await this.model
      .find({ platform, platformAccount, status: OrderStatus.AWAITING_REVIEW })
      .select('code snapshot.scope snapshot.course snapshot.courses')
      .lean();

    const wanted = new Set(courses.map(String));
    const clash = waiting.find((order) => {
      if (scope === OfferScope.ALL || order.snapshot.scope === OfferScope.ALL) return true;
      const theirs = [order.snapshot.course, ...(order.snapshot.courses ?? [])].filter(Boolean).map(String);
      return theirs.some((course) => wanted.has(course));
    });

    if (clash) {
      throw new ConflictException({
        code: 'ORDER_UNDER_REVIEW',
        message: `طلبك ${clash.code} ما زال قيد المراجعة — يُرجى انتظار نتيجته قبل إنشاء طلب آخر`,
      });
    }
  }

    private async currencyOf(platform: PlatformDocument): Promise<string> {
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    if (!currency) {
      throw new BadRequestException({ code: 'PLATFORM_CURRENCY_MISSING', message: 'لم تُحدَّد عملة للمنصّة — يجب أن يحدّدها مالكها من الإعدادات' });
    }
    return currency;
  }

  private async createWithUniqueCode(data: Record<string, unknown>): Promise<OrderDocument> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.model.create({ ...data, code: generateOrderCode() });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }
    this.logger.error('order code collisions — 5 attempts');
    throw new BadRequestException('تعذّر إنشاء الطلب. يُرجى المحاولة مرّة أخرى.');
  }
}
