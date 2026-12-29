import { UseGuards } from '@nestjs/common';
import { Args, Field, Float, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { GetMediaOverviewService } from 'src/domains/media/admin-media/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminMediaOverviewMetric')
export class AdminMediaOverviewMetric {
  @Field(() => String, { description: 'files · bytes' }) key: string;
  @Field(() => Float) total: number;
  @Field(() => Float, { description: 'نفس القياس في الفترة السابقة بنفس الطول' }) previous: number;
  @Field(() => [Float], { description: 'قيمة لكل يوم من `days`' }) series: number[];
}

@ObjectType('AdminMediaOverviewResponse')
export class AdminMediaOverviewResponse extends BaseResponse {
  @Field(() => [String], { description: 'أيام الفترة YYYY-MM-DD بتوقيت القاهرة' }) days: string[];
  @Field(() => [AdminMediaOverviewMetric]) metrics: AdminMediaOverviewMetric[];
  @Field(() => Float, { description: 'متوسط حجم الملف المرفوع بالبايت' }) averageBytes: number;
  @Field(() => Int, { description: 'عدد منصّات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalPlatforms: number;
  @Field(() => Int, { description: 'عدد حسابات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalUsers: number;
  @Field(() => Int, { description: 'أيام حصل فيها رفع' }) activeDays: number;
  @Field(() => Int, { description: 'متوسط الملفات في اليوم النشط' }) dailyRate: number;
}

@Resolver()
export class AdminMediaOverviewResolver {
  constructor(private readonly getMediaOverviewService: GetMediaOverviewService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminMediaOverviewResponse, {
    name: 'mediaOverview',
    description: 'نشاط رفع الوسائط على كل المنصّات يومًا بيوم، مع الفترة السابقة للمقارنة — مجمّعة بس',
  })
  async mediaOverview(
    @Args('from', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) from: string | null,
    @Args('to', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) to: string | null,
    @Args('includeInternal', { type: () => Boolean, nullable: true, description: 'يحسب منصّات الفريق وحساباته (internal) — الافتراضي لأ' })
    includeInternal: boolean | null,
  ): Promise<AdminMediaOverviewResponse> {
    const overview = await this.getMediaOverviewService.execute({ from, to, includeInternal });
    return { success: true, message: 'تم جلب نشاط الوسائط', ...overview };
  }
}
