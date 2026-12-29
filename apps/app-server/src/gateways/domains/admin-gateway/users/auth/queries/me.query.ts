import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { VerifyAdminUserService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { AdminMeResponse } from '../models';

@Resolver()
export class MeQuery {
  constructor(private readonly verifyAdminUserService: VerifyAdminUserService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @Query(() => AdminMeResponse, { name: 'me', description: 'الأدمن الحالي + صلاحياته الفعلية' })
  async me(@CurrentUser('_id') userId: string): Promise<AdminMeResponse> {
    const { user, admin } = await this.verifyAdminUserService.execute(userId);
    await user.populate('adminRole');
    return { success: true, message: 'تم جلب بيانات المشرف', user: user as any, admin };
  }
}
