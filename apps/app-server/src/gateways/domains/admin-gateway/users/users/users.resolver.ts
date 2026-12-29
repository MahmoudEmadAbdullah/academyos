import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindWalletBalancesService } from 'src/domains/billing/admin-billing/services';
import { CountPlatformsByOwnersService } from 'src/domains/platforms/admin-platforms/services';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { FindUsersPageService, SetUserInternalService, SummarizeUserAttributionService } from 'src/domains/users/admin-users/services';
import { CurrentAdmin, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminFindUsersInput, AdminListedUsersResponse, AdminSetUserInternalInput, AdminUsersAttributionResponse } from './users.models';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminUsersListResolver {
  constructor(
    private readonly findUsersPageService: FindUsersPageService,
    private readonly summarizeUserAttributionService: SummarizeUserAttributionService,
    private readonly findWalletBalancesService: FindWalletBalancesService,
    private readonly countPlatformsByOwnersService: CountPlatformsByOwnersService,
    private readonly setUserInternalService: SetUserInternalService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.USERS_WRITE)
  @Mutation(() => BaseResponse, { name: 'setUserInternal', description: 'علامة «مستخدم داخلي» — للفرز في لوحة الإدارة، مش صلاحية' })
  async setUserInternal(@Args('input') input: AdminSetUserInternalInput): Promise<BaseResponse> {
    await this.setUserInternalService.execute(input.user, input.internal);
    return { success: true, message: input.internal ? 'تم تعليم المستخدم كداخلي' : 'تمت إزالة علامة المستخدم الداخلي' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.USERS_READ)
  @Query(() => AdminListedUsersResponse, { name: 'users', description: 'كل المستخدمين — الأحدث أولًا، ببحث وفترة تسجيل' })
  async users(
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input', { type: () => AdminFindUsersInput, nullable: true }) input: AdminFindUsersInput | null,
  ): Promise<AdminListedUsersResponse> {
    const { data, pagination } = await this.findUsersPageService.execute(input ?? {});
    const ids = data.map((user) => String(user._id));
    const seesBalance = admin.isSuperAdmin || admin.scopes.includes(AdminScope.BILLING_READ);

    const [balances, platforms] = await Promise.all([
      seesBalance ? this.findWalletBalancesService.execute(ids) : Promise.resolve(new Map<string, number>()),
      this.countPlatformsByOwnersService.execute(ids),
    ]);

    return {
      success: true,
      message: 'تم جلب المستخدمين',
      pagination,
      data: data.map((user) => {
        const id = String(user._id);
        const utm = user.utm && Object.values(user.utm).some(Boolean) ? user.utm : null;
        return {
          _id: id,
          fullname: user.fullname,
          avatarUrl: (user as { avatarUrl?: string | null }).avatarUrl ?? null,
          email: user.email ?? null,
          phone: user.phone ?? null,
          emailVerified: Boolean(user.emailVerified),
          phoneVerified: Boolean(user.phoneVerified),
          blocked: Boolean(user.blocked),
          isAdmin: Boolean(user.adminRole),
          internal: Boolean(user.internal),
          platforms: platforms.get(id) ?? 0,
          provider: user.provider ?? null,
          registerSource: user.register_source ?? null,
          utm: utm && {
            source: utm.utm_source ?? null,
            medium: utm.utm_medium ?? null,
            campaign: utm.utm_campaign ?? null,
            content: utm.utm_content ?? null,
            term: utm.utm_term ?? null,
            adset: utm.utm_adset ?? null,
          },
          balanceMinor: seesBalance ? (balances.get(id) ?? 0) : null,
          createdAt: user.createdAt ?? null,
          lastSeen: user.lastSeen ?? null,
        };
      }),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.USERS_READ)
  @Query(() => AdminUsersAttributionResponse, {
    name: 'usersAttribution',
    description: 'من أين جاء المستخدمون (UTM ومنصّة التسجيل) لفترة تسجيل — أرقام مجمّعة بس',
  })
  async usersAttribution(
    @Args('from', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) from: string | null,
    @Args('to', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) to: string | null,
    @Args('includeInternal', { type: () => Boolean, nullable: true, description: 'يحسب منصّات الفريق وحساباته (internal) — الافتراضي لأ' })
    includeInternal: boolean | null,
  ): Promise<AdminUsersAttributionResponse> {
    const summary = await this.summarizeUserAttributionService.execute({ from, to, includeInternal });
    return { success: true, message: 'تم جلب مصادر التسجيل', ...summary };
  }
}
