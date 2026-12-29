import { UseGuards } from '@nestjs/common';
import { Args, Field, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { FindAdminCandidateService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminUser } from '../../auth/models';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminCandidateResponse')
export class AdminCandidateResponse extends BaseResponse {
  @Field(() => AdminUser, { nullable: true, description: 'null = مفيش حساب بالمعرّف ده' }) user: AdminUser | null;
}

@Resolver()
export class AdminCandidateQuery {
  constructor(private readonly findAdminCandidateService: FindAdminCandidateService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Query(() => AdminCandidateResponse, {
    name: 'adminCandidate',
    description: 'حساب بمعرّفه الكامل (بريد أو هاتف) لإسناد دور إداري له — مطابقة تامّة',
  })
  async adminCandidate(@Args('identifier') identifier: string): Promise<AdminCandidateResponse> {
    const user = await this.findAdminCandidateService.execute(identifier);
    return { success: true, message: user ? 'تم العثور على الحساب' : 'لا يوجد حساب بهذا المعرّف', user: user as never };
  }
}
