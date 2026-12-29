import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CreatePlanService } from 'src/domains/billing/admin-billing/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminBillingPlanResponse, AdminCreateBillingPlanInput, toAdminPlan } from './billing.models';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminPlansResolver {
  constructor(private readonly createPlanService: CreatePlanService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminBillingPlanResponse, {
    name: 'createBillingPlan',
    description: 'باقة مدفوعة جديدة منسوخة من باقة موجودة — بتتولد مخفية لحد ما تتراجع وتتظهر',
  })
  async createBillingPlan(@Args('input') input: AdminCreateBillingPlanInput): Promise<AdminBillingPlanResponse> {
    const plan = await this.createPlanService.execute(input);
    return { success: true, message: 'تم إنشاء الباقة — مخفية حتى تُظهرها', plan: toAdminPlan(plan) };
  }
}
