import { AdminLocalizedText } from './billing.models';
import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsMongoId, IsOptional } from 'class-validator';
import 'src/gateways/shared/graphql/billing-enums';
import { FindPaymentsService } from 'src/domains/billing/payments/services';
import { FindPlatformsByIdsService } from 'src/domains/platforms/admin-platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import { AdminSubscriptionOwner, AdminSubscriptionPlatform } from './subscriptions.resolver';
import {
  AdminScope,
  BillingGatewayKey,
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  SubscriptionPeriod,
} from '@academyos/enums';

@InputType('AdminFindPaymentsInput')
export class AdminFindPaymentsInput extends AdminPaginationInput {
  @Field(() => PaymentSource, { nullable: true }) @IsOptional() @IsEnum(PaymentSource)
  source?: PaymentSource | null;

  @Field(() => PaymentPurpose, { nullable: true }) @IsOptional() @IsEnum(PaymentPurpose)
  purpose?: PaymentPurpose | null;

  @Field(() => PaymentStatus, { nullable: true }) @IsOptional() @IsEnum(PaymentStatus)
  status?: PaymentStatus | null;

  @Field(() => Boolean, { nullable: true, description: 'مدفوعة والغرض ماتنفّذش' }) @IsOptional() @IsBoolean()
  attention?: boolean | null;

  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId()
  user?: string | null;

  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId()
  platform?: string | null;
}

@ObjectType('AdminPaymentRow')
export class AdminPaymentRow {
  @Field(() => ID) _id: string;
  @Field(() => PaymentSource) source: PaymentSource;
  @Field(() => PaymentPurpose) purpose: PaymentPurpose;
  @Field(() => PaymentStatus) status: PaymentStatus;
  @Field(() => PaymentMethod, { nullable: true }) method: PaymentMethod | null;
  @Field(() => BillingGatewayKey, { nullable: true }) provider: BillingGatewayKey | null;
  @Field(() => Int) amountMinor: number;
  @Field(() => Int) feeMinor: number;
  @Field(() => Int) totalMinor: number;
  @Field(() => String) currency: string;
  @Field(() => AdminSubscriptionOwner, { nullable: true, description: 'الدافع' }) user: AdminSubscriptionOwner | null;
  @Field(() => AdminSubscriptionPlatform, { nullable: true }) platform: AdminSubscriptionPlatform | null;
  @Field(() => String, { nullable: true }) planKey: string | null;
  @Field(() => SubscriptionPeriod, { nullable: true }) period: SubscriptionPeriod | null;
  @Field(() => String, { nullable: true }) promoCode: string | null;
  @Field(() => AdminLocalizedText, { nullable: true, description: 'الحزمة مع QUOTA_PACK — اسمها وقت الدفع' }) packName: AdminLocalizedText | null;
  @Field(() => ID, { nullable: true }) subscription: string | null;
  @Field(() => ID, { nullable: true }) topUpRequest: string | null;
  @Field(() => AdminSubscriptionOwner, { nullable: true, description: 'الأدمن — تفعيل أو مراجعة تحويل' }) actor: AdminSubscriptionOwner | null;
  @Field(() => String, { nullable: true, description: 'سبب تفعيل الأدمن' }) reason: string | null;
  @Field(() => String, { nullable: true, description: 'مرجع العملية عند البوابة' }) providerTransactionId: string | null;
  @Field(() => String, { nullable: true }) failureReason: string | null;
  @Field(() => String, { nullable: true }) fulfillmentError: string | null;
  @Field(() => Date, { nullable: true }) paidAt: Date | null;
  @Field(() => Date, { nullable: true }) fulfilledAt: Date | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('AdminPaymentTotals')
export class AdminPaymentTotals {
  @Field(() => Int, { description: 'المدفوع في نفس الفلتر — من غير رسوم البوابة' }) paidMinor: number;
  @Field(() => Int, { description: 'رسوم البوابة المحصّلة في نفس الفلتر' }) feesMinor: number;
  @Field(() => Int, { description: 'كل المعاملات اللي محتاجة متابعة — مش مقيّد بالفلتر' }) attention: number;
}

@ObjectType('AdminPaymentsResponse')
export class AdminPaymentsResponse extends BaseResponse {
  @Field(() => [AdminPaymentRow]) data: AdminPaymentRow[];
  @Field(() => AdminPaymentTotals) totals: AdminPaymentTotals;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@Resolver()
export class AdminPaymentsResolver {
  constructor(
    private readonly findPaymentsService: FindPaymentsService,
    private readonly findPlatformsByIdsService: FindPlatformsByIdsService,
    private readonly findUserByIdService: FindUserByIdService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminPaymentsResponse, { name: 'billingPayments', description: 'المعاملات — الأحدث أولًا، بمجموع المدفوع وعدّاد «يحتاج متابعة»' })
  async billingPayments(
    @Args('input', { type: () => AdminFindPaymentsInput, nullable: true }) input: AdminFindPaymentsInput | null,
  ): Promise<AdminPaymentsResponse> {
    const page = input?.page ?? 1;
    const limit = input?.limit ?? 20;
    const [result, attention] = await Promise.all([
      this.findPaymentsService.all(
        {
          source: input?.source,
          purpose: input?.purpose,
          status: input?.status,
          attention: input?.attention,
          user: input?.user,
          platform: input?.platform,
        },
        page,
        limit,
      ),
      this.findPaymentsService.countAttention(),
    ]);

    const platforms = await this.findPlatformsByIdsService.execute(result.data.filter((row) => row.platform).map((row) => String(row.platform)));
    const users = await this.usersOf(result.data.flatMap((row) => [row.user, row.actor].filter(Boolean).map(String)));
    const totalPages = Math.max(1, Math.ceil(result.total / limit));

    return {
      success: true,
      message: 'تم جلب المعاملات',
      totals: { paidMinor: result.paidMinor, feesMinor: result.feesMinor, attention },
      pagination: { page, limit, totalItems: result.total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
      data: result.data.map((row) => ({
        _id: String(row._id),
        source: row.source,
        purpose: row.purpose,
        status: row.status,
        method: row.method,
        provider: row.provider,
        amountMinor: row.amountMinor,
        feeMinor: row.feeMinor,
        totalMinor: row.totalMinor,
        currency: row.currency,
        user: row.user ? users.get(String(row.user)) ?? null : null,
        platform: row.platform ? platforms.get(String(row.platform)) ?? null : null,
        planKey: row.intent?.plan ?? null,
        period: row.intent?.period ?? null,
        promoCode: row.intent?.promo?.code ?? null,
        packName: row.pack?.name ?? null,
        subscription: row.subscription ? String(row.subscription) : null,
        topUpRequest: row.topUpRequest ? String(row.topUpRequest) : null,
        actor: row.actor ? users.get(String(row.actor)) ?? null : null,
        reason: row.reason,
        providerTransactionId: row.providerTransactionId,
        failureReason: row.failureReason,
        fulfillmentError: row.fulfillmentError,
        paidAt: row.paidAt,
        fulfilledAt: row.fulfilledAt,
        createdAt: row.createdAt as Date,
      })),
    };
  }

  private async usersOf(ids: string[]): Promise<Map<string, AdminSubscriptionOwner>> {
    const unique = [...new Set(ids)];
    const rows = await Promise.all(unique.map((id) => this.findUserByIdService.execute(id)));
    const map = new Map<string, AdminSubscriptionOwner>();
    rows.forEach((user, index) => {
      if (user) map.set(unique[index], { _id: String(user._id), fullname: user.fullname, email: user.email ?? null, phone: user.phone ?? null });
    });
    return map;
  }
}
