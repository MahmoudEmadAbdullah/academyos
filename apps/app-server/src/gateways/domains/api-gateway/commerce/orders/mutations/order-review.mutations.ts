import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { RefundOrderService, ReviewOrderService } from 'src/domains/commerce/orders/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiOrderResponse } from '../models/order.model';
import { toApiOrder } from '../models/order.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class OrderReviewMutations {
  constructor(
    private readonly reviewOrderService: ReviewOrderService,
    private readonly refundOrderService: RefundOrderService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_REVIEW)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Mutation(() => ApiOrderResponse, { name: 'approveOrder', description: 'قبول التحويل — الوصول بيتفتح فورًا' })
  async approveOrder(
    @Args('order', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiOrderResponse> {
    const order = await this.reviewOrderService.approve(String(platform._id), id, userId);
    return { success: true, message: 'تم القبول وفتح الوصول', order: toApiOrder(order) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_REVIEW)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Mutation(() => ApiOrderResponse, { name: 'rejectOrder', description: 'الطالب بيشوف السبب ويقدر يرفع إثبات تاني' })
  async rejectOrder(
    @Args('order', { type: () => ID }) id: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiOrderResponse> {
    const order = await this.reviewOrderService.reject(String(platform._id), id, userId, reason);
    return { success: true, message: 'تم الرفض', order: toApiOrder(order) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_REVIEW)
  @CourseScoped('التقييد ضمني: FindPlatformOrderService · ListPlatformOrdersService · SummarizePlatformOrdersService (ordersFilter)')
  @Mutation(() => ApiOrderResponse, { name: 'refundOrder', description: 'بيقفل الوصول — الفلوس بترجع من برّه' })
  async refundOrder(
    @Args('order', { type: () => ID }) id: string,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiOrderResponse> {
    const order = await this.refundOrderService.execute(String(platform._id), id, userId, reason ?? '');
    return { success: true, message: 'تم الاسترداد وإلغاء الوصول', order: toApiOrder(order) };
  }
}
