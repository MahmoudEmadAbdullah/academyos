import { FindStoreBlogService } from 'src/domains/blog/blog/services';
import { blogSpaceOfPlatform } from 'src/shared/constants';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { OrderDocument } from 'src/domains/commerce/orders/schemas/order.schema';
import {
  CreateOrderService,
  CreatePaymentProofUploadService,
  QuoteOrderCouponService,
  FindOrderProofsService,
  FindPlatformOrderService,
  FindStudentOrdersService,
  SubmitManualProofService,
  SyncGatewayOrderService,
} from 'src/domains/commerce/orders/services';
import { FindPlatformOfferService } from 'src/domains/commerce/offers/services';
import { FindPaymentInstallationService } from 'src/domains/commerce/payment-installations/services';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { FindAccountByIdService } from 'src/domains/accounts/accounts/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import {
  ApiCreateOrderInput,
  ApiCreatePaymentProofUploadInput,
  ApiPreviewCouponInput,
  ApiSubmitPaymentProofInput,
} from '../inputs/store-commerce.inputs';
import {
  ApiCouponPreviewResponse,
  ApiCreateOrderResponse,
  ApiMyOrdersResponse,
  ApiPaymentInstruction,
  ApiPaymentProofUploadResponse,
  ApiStoreOrderResponse,
} from '../models/store-commerce.model';
import { toApiOrder } from '../../orders/models/order.mapper';
import { ProofStatus } from '@academyos/enums';

@Resolver()
export class StoreOrdersResolver {
  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly findAccountByIdService: FindAccountByIdService,
    private readonly createOrderService: CreateOrderService,
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly findStudentOrdersService: FindStudentOrdersService,
    private readonly findOrderProofsService: FindOrderProofsService,
    private readonly submitManualProofService: SubmitManualProofService,
    private readonly createPaymentProofUploadService: CreatePaymentProofUploadService,
    private readonly syncGatewayOrderService: SyncGatewayOrderService,
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly findPlatformOfferService: FindPlatformOfferService,
    private readonly quoteOrderCouponService: QuoteOrderCouponService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly findStoreBlogService: FindStoreBlogService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiCreateOrderResponse, { name: 'createOrder', description: 'طلب شراء عرض بطريقة دفع' })
  async createOrder(
    @Args('input') input: ApiCreateOrderInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCreateOrderResponse> {
    const [platform, platformAccount, account] = await Promise.all([
      this.findPlatformByIdService.execute(student.platform),
      this.findPlatformAccountService.byId(student.platform, student.platformAccount),
      this.findAccountByIdService.execute(student.account),
    ]);

    if (!(await this.platformEntitlementsService.isActive(platform))) {
      throw new ForbiddenException({
        code: 'PLATFORM_SALES_CLOSED',
        message: 'الشراء من هذه المنصّة متوقّف مؤقّتًا. يُرجى التواصل مع إدارة المنصّة.',
      });
    }

    const sourcePost = input.blogSource
      ? await this.findStoreBlogService.publishedId(blogSpaceOfPlatform(String(platform._id)), input.blogSource).catch(() => null)
      : null;

    const { order, redirectUrl } = await this.createOrderService.execute({
      platform,
      platformAccount: student.platformAccount,
      offer: input.offer,
      installation: input.method,
      coupon: input.coupon ?? null,
      sourcePost,
      student: {
        fullname: platformAccount?.displayName || account.fullname,
        email: account.email ?? null,
        phone: platformAccount?.phone ?? null,
      },
    });

    return { success: true, message: 'تم إنشاء الطلب', order: toApiOrder(order), redirectUrl };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiCouponPreviewResponse, { name: 'previewCoupon', description: 'الخصم على عرض قبل الدفع' })
  async previewCoupon(
    @Args('input') input: ApiPreviewCouponInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCouponPreviewResponse> {
    const offer = await this.findPlatformOfferService.execute(student.platform, input.offer);
    const quote = await this.quoteOrderCouponService.execute(student.platform, student.platformAccount, offer, input.code);
    return {
      success: true,
      message: 'تم تطبيق الكوبون',
      code: quote.coupon.code,
      discountMinor: quote.discountMinor,
      amountMinor: quote.amountMinor,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStoreOrderResponse, { name: 'storeOrder', description: 'طلب الطالب بتعليمات الدفع' })
  async storeOrder(
    @Args('host') _host: string,
    @Args('code') code: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreOrderResponse> {
    const order = await this.findPlatformOrderService.byCode(student.platform, code, student.platformAccount);
    return this.respond(student, order, 'تم جلب الطلب');
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiPaymentProofUploadResponse, {
    name: 'createPaymentProofUpload',
    description: 'رابط رفع لصورة إيصال التحويل — لطلب الطالب نفسه ولسه بيقبل إثبات',
  })
  async createPaymentProofUpload(
    @Args('input') input: ApiCreatePaymentProofUploadInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiPaymentProofUploadResponse> {
    const upload = await this.createPaymentProofUploadService.execute({
      platformId: student.platform,
      platformAccountId: student.platformAccount,
      code: input.code,
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });
    return {
      success: true,
      message: 'ارفع الصورة على الرابط',
      uploadUrl: upload.uploadUrl,
      receiptKey: upload.key,
      expiresInSec: upload.expiresInSec,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStoreOrderResponse, { name: 'submitPaymentProof', description: 'بيانات التحويل — بتروح للمراجعة' })
  async submitPaymentProof(
    @Args('input') input: ApiSubmitPaymentProofInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreOrderResponse> {
    const order = await this.submitManualProofService.execute({
      platformId: student.platform,
      platformAccountId: student.platformAccount,
      code: input.code,
      senderNumber: input.senderNumber,
      reference: input.reference,
      amountMinor: input.amountMinor,
      note: input.note,
      receiptKey: input.receiptKey,
    });
    return this.respond(student, order, 'وصلنا التحويل — ستتم مراجعته وتفعيله قريبًا');
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStoreOrderResponse, {
    name: 'syncOrder',
    description: 'بعد الرجوع من البوابة — بيسأل البوابة عن الحالة لو الإشعار اتأخّر',
  })
  async syncOrder(
    @Args('host') _host: string,
    @Args('code') code: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreOrderResponse> {
    const order = await this.syncGatewayOrderService.execute(student.platform, code, student.platformAccount);
    return this.respond(student, order, 'تم تحديث الطلب');
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyOrdersResponse, { name: 'myOrders', description: 'طلبات الطالب في المنصّة دي' })
  async myOrders(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiMyOrdersResponse> {
    const orders = await this.findStudentOrdersService.execute(student.platform, student.platformAccount);
    return { success: true, message: 'تم جلب طلباتك', orders: orders.map((order) => toApiOrder(order)) };
  }

  private async respond(student: StudentContext, order: OrderDocument, message: string): Promise<ApiStoreOrderResponse> {
    const proofs = await this.findOrderProofsService.execute(student.platform, order._id as never);
    return {
      success: true,
      message,
      order: toApiOrder(order, { proof: proofs[0] ?? null }),
      instructions: await this.instructionsFor(student.platform, order),
      rejectedProofs: proofs.filter((proof) => proof.status === ProofStatus.REJECTED).length,
    };
  }

  private async instructionsFor(platformId: string, order: OrderDocument): Promise<ApiPaymentInstruction[]> {
    const provider = getProvider(order.provider);
    if (provider.gateway) return [];

    const installation = await this.findPaymentInstallationService
      .execute(platformId, String(order.installation))
      .catch(() => null);
    if (!installation || installation.deleted) return [];

    return provider.fields
      .filter((field) => field.public && installation.settings.get(field.key))
      .map((field) => ({
        key: field.key,
        label: field.label,
        value: installation.settings.get(field.key) as string,
        ltr: field.ltr ?? false,
        multiline: field.type === 'textarea',
      }));
  }
}
