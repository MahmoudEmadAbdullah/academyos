import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { FindSubscriptionsPageService } from 'src/domains/billing/admin-billing/services';
import { ADMIN_SUBSCRIPTION_FILTERS, AdminSubscriptionFilter } from 'src/domains/billing/admin-billing/utils/subscription-state.util';
import { FindAllPlatformsService, FindPlatformsByIdsService } from 'src/domains/platforms/admin-platforms/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import { AdminLocalizedText } from './billing.models';
import { AdminScope, SubscriptionPeriod } from '@academyos/enums';

const SEARCH_PLATFORMS_LIMIT = 100;

@InputType('AdminFindSubscriptionsInput')
export class AdminFindSubscriptionsInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'paid · trial · expired · expiring' })
  @IsOptional() @IsIn([...ADMIN_SUBSCRIPTION_FILTERS])
  filter?: AdminSubscriptionFilter;

  @Field(() => String, { nullable: true, description: 'مفتاح باقة' })
  @IsOptional() @IsString() @MaxLength(40)
  plan?: string;

  @Field(() => String, { nullable: true, description: 'اسم المنصّة أو نطاقها الفرعي' })
  @IsOptional() @IsString() @MaxLength(80)
  search?: string;
}

@ObjectType('AdminSubscriptionOwner')
export class AdminSubscriptionOwner {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('AdminSubscriptionPlatform')
export class AdminSubscriptionPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => AdminSubscriptionOwner, { nullable: true }) owner: AdminSubscriptionOwner | null;
}

@ObjectType('AdminSubscriptionRow')
export class AdminSubscriptionRow {
  @Field(() => ID) _id: string;
  @Field(() => AdminSubscriptionPlatform, { nullable: true, description: 'null لو المنصّة اتشالت من القاعدة' }) platform: AdminSubscriptionPlatform | null;
  @Field(() => String) planKey: string;
  @Field(() => AdminLocalizedText) planName: AdminLocalizedText;
  @Field(() => SubscriptionPeriod, { nullable: true, description: 'null للتجربة' }) period: SubscriptionPeriod | null;
  @Field(() => String, { description: 'paid · trial · expired — من التاريخ' }) state: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date) endsAt: Date;
  @Field(() => Int) daysLeft: number;
  @Field(() => Boolean) autoRenew: boolean;
  @Field(() => String, { description: 'system · admin · owner · renewal' }) source: string;
}

@ObjectType('AdminSubscriptionCounts')
export class AdminSubscriptionCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) paid: number;
  @Field(() => Int) trial: number;
  @Field(() => Int) expired: number;
  @Field(() => Int, { description: 'مدفوع ساري ينتهي خلال أسبوع' }) expiring: number;
}

@ObjectType('AdminSubscriptionsResponse')
export class AdminSubscriptionsResponse extends BaseResponse {
  @Field(() => [AdminSubscriptionRow]) data: AdminSubscriptionRow[];
  @Field(() => AdminSubscriptionCounts) counts: AdminSubscriptionCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@Resolver()
export class AdminSubscriptionsResolver {
  constructor(
    private readonly findSubscriptionsPageService: FindSubscriptionsPageService,
    private readonly findPlatformsByIdsService: FindPlatformsByIdsService,
    private readonly findAllPlatformsService: FindAllPlatformsService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminSubscriptionsResponse, {
    name: 'subscriptions',
    description: 'اشتراك كل منصّة الجاري — الأقرب انتهاءً أولًا، بعدّاد لكل حالة',
  })
  async subscriptions(
    @Args('input', { type: () => AdminFindSubscriptionsInput, nullable: true }) input: AdminFindSubscriptionsInput | null,
  ): Promise<AdminSubscriptionsResponse> {
    const search = input?.search?.trim();
    let platforms: string[] | null = null;
    if (search) {
      const found = (await this.findAllPlatformsService.execute({ search, limit: SEARCH_PLATFORMS_LIMIT })) as { data?: { _id: unknown }[] };
      platforms = (found.data ?? []).map((platform) => String(platform._id));
    }

    const result = await this.findSubscriptionsPageService.execute({
      filter: input?.filter ?? null,
      plan: input?.plan ?? null,
      platforms,
      page: input?.page,
      limit: input?.limit,
    });

    const briefs = await this.findPlatformsByIdsService.execute(result.data.map((row) => row.platform));

    return {
      success: true,
      message: 'تم جلب الاشتراكات',
      counts: result.counts,
      pagination: result.pagination,
      data: result.data.map((row) => ({ ...row, platform: briefs.get(row.platform) ?? null })),
    };
  }
}
