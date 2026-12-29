import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services';
import {
  FindOrderProofsService,
  FindPlatformOrderService,
  ListPlatformOrdersService,
  SummarizePlatformOrdersService,
} from 'src/domains/commerce/orders/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { FindAccountByIdService } from 'src/domains/accounts/accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiFindPlatformOrdersInput } from '../inputs/order.inputs';
import {
  ApiOrderStudent,
  ApiOrdersSummaryResponse,
  ApiPlatformOrderResponse,
  ApiPlatformOrdersResponse,
} from '../models/order.model';
import { OrderRow, toApiOrder, toApiOrderRow, toApiProof } from '../models/order.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformOrdersQuery {
  constructor(
    private readonly listPlatformOrdersService: ListPlatformOrdersService,
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly findOrderProofsService: FindOrderProofsService,
    private readonly summarizePlatformOrdersService: SummarizePlatformOrdersService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly findAccountByIdService: FindAccountByIdService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_READ)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Query(() => ApiPlatformOrdersResponse, { name: 'platformOrders', description: 'طلبات المنصّة' })
  async platformOrders(
    @Args('input', { type: () => ApiFindPlatformOrdersInput, nullable: true }) input: ApiFindPlatformOrdersInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformOrdersResponse> {
    const result = await this.listPlatformOrdersService.execute({ platform: String(platform._id), ...(input ?? {}) });
    return {
      success: true,
      message: 'تم جلب الطلبات',
      data: (result.data as OrderRow[]).map(toApiOrderRow),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_READ)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Query(() => ApiPlatformOrderResponse, { name: 'platformOrder', description: 'طلب بإثباتاته وسجلّه' })
  async platformOrder(
    @Args('order', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformOrderResponse> {
    const platformId = String(platform._id);
    const order = await this.findPlatformOrderService.execute(platformId, id);

    const [proofs, platformAccount] = await Promise.all([
      this.findOrderProofsService.execute(platformId, order._id as never),
      this.findPlatformAccountService.byId(platformId, String(order.platformAccount)),
    ]);

    let student: ApiOrderStudent | null = null;
    if (platformAccount) {
      const account = await this.findAccountByIdService.execute(String(platformAccount.account));
      student = {
        _id: String(platformAccount._id),
        name: platformAccount.displayName || account.fullname,
        email: account.email ?? null,
        phone: platformAccount.phone ?? null,
      };
    }

    return {
      success: true,
      message: 'تم جلب الطلب',
      order: toApiOrder(order, { student, proof: proofs[0] ?? null }),
      proofs: proofs.map(toApiProof),
      events: order.events.map((event) => ({ at: event.at, kind: event.kind, note: event.note ?? null })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_READ)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Query(() => ApiOrdersSummaryResponse, { name: 'ordersSummary', description: 'أرقام المبيعات وعدد المستني مراجعة' })
  async ordersSummary(@CurrentPlatform() platform: PlatformDocument): Promise<ApiOrdersSummaryResponse> {
    const [summary, currency] = await Promise.all([
      this.summarizePlatformOrdersService.execute(String(platform._id)),
      this.resolvePlatformCurrencyService.execute(platform),
    ]);
    return { success: true, message: 'تم جلب الأرقام', summary: { ...summary, currency } };
  }
}
