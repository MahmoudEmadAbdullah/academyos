import { UseGuards } from '@nestjs/common';
import { Args, Field, Float, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { GetAdminOverviewService } from 'src/domains/intelligence/admin-overview/services/get-admin-overview.service';
import { CurrentAdmin, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminOverviewText')
export class AdminOverviewText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('AdminOverviewMetric')
export class AdminOverviewMetric {
  @Field(() => String, { description: 'users · platforms · students · subscriptions · topUps' }) key: string;
  @Field(() => String, { description: 'count أو money (بأصغر وحدة)' }) unit: string;
  @Field(() => Float) total: number;
  @Field(() => Float, { description: 'نفس القياس في الفترة السابقة بنفس الطول' }) previous: number;
  @Field(() => [Float], { description: 'قيمة لكل يوم من `days`' }) series: number[];
}

@ObjectType('AdminOverviewPlanShare')
export class AdminOverviewPlanShare {
  @Field(() => String) key: string;
  @Field(() => AdminOverviewText) name: AdminOverviewText;
  @Field(() => Int) count: number;
}

@ObjectType('AdminOverviewResponse')
export class AdminOverviewResponse extends BaseResponse {
  @Field(() => [String], { description: 'أيام الفترة YYYY-MM-DD بتوقيت القاهرة' }) days: string[];
  @Field(() => [AdminOverviewMetric], { description: 'القياسات اللي دور المشرف بيفتحها بس' }) metrics: AdminOverviewMetric[];
  @Field(() => [AdminOverviewPlanShare], { nullable: true, description: 'الاشتراكات الشغّالة دلوقتي على باقاتها — null من غير صلاحية الفوترة' })
  plans: AdminOverviewPlanShare[] | null;
  @Field(() => Int, { description: 'عدد منصّات فريق أكاديمي أو إس — مستثناة من الأرقام إلا مع includeInternal' })
  internalPlatforms: number;
  @Field(() => Int, { description: 'عدد حسابات فريق أكاديمي أو إس — مستثناة من الأرقام إلا مع includeInternal' })
  internalUsers: number;
}

@Resolver()
export class AdminOverviewResolver {
  constructor(private readonly getAdminOverviewService: GetAdminOverviewService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.USERS_READ, AdminScope.PLATFORMS_READ, AdminScope.BILLING_READ)
  @Query(() => AdminOverviewResponse, {
    name: 'adminOverview',
    description: 'أرقام أكاديمي أو إس يومًا بيوم لفترة، مع الفترة السابقة للمقارنة — مجمّعة بس',
  })
  async adminOverview(
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('from', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) from: string | null,
    @Args('to', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) to: string | null,
    @Args('includeInternal', { type: () => Boolean, nullable: true, description: 'يحسب منصّات الفريق وحساباته (internal) — الافتراضي لأ' })
    includeInternal: boolean | null,
  ): Promise<AdminOverviewResponse> {
    const overview = await this.getAdminOverviewService.execute({
      from,
      to,
      includeInternal,
      scopes: admin.scopes,
      isSuperAdmin: admin.isSuperAdmin,
    });
    return { success: true, message: 'تم جلب النظرة العامّة', ...overview };
  }
}
