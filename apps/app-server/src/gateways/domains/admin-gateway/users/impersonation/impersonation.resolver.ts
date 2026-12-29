import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Context, Field, ID, InputType, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsMongoId, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { FindPlatformForAdminService } from 'src/domains/platforms/admin-platforms/services';
import { FindImpersonationGrantsService, StartImpersonationService } from 'src/domains/users/admin-auth/admin-impersonation/services';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentAdmin, CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../../shared/models/pagination.model';
import { IMPERSONATION_REASON_MAX, IMPERSONATION_REASON_MIN } from 'src/shared/constants';
import { AdminScope } from '@academyos/enums';

@InputType('AdminStartImpersonationInput')
export class AdminStartImpersonationInput {
  @Field(() => ID) @IsMongoId()
  platform: string;

  @Field(() => String, { description: 'سبب الدخول — بيتحفظ في سجلّ التدقيق' })
  @IsString() @MinLength(IMPERSONATION_REASON_MIN) @MaxLength(IMPERSONATION_REASON_MAX)
  reason: string;
}

@ObjectType('AdminStartImpersonationResponse')
export class AdminStartImpersonationResponse extends BaseResponse {
  @Field(() => String, { description: 'رابط في لوحة المنصّات — صالح لدقيقة ولمرّة واحدة' }) url: string;
  @Field(() => Date) expiresAt: Date;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

@InputType('AdminImpersonationLogInput')
export class AdminImpersonationLogInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'النطاق الفرعي للمنصّة أو السبب' })
  @IsOptional() @IsString() @MaxLength(80)
  search?: string;

  @Field(() => String, { nullable: true, description: 'وقت الطلب من — YYYY-MM-DD بتوقيت القاهرة' })
  @IsOptional() @Matches(DAY)
  from?: string;

  @Field(() => String, { nullable: true })
  @IsOptional() @Matches(DAY)
  to?: string;
}

@ObjectType('AdminImpersonationParty')
export class AdminImpersonationParty {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('AdminImpersonationEntry')
export class AdminImpersonationEntry {
  @Field(() => ID) _id: string;
  @Field(() => AdminImpersonationParty, { nullable: true, description: 'المشرف اللي طلب الدخول' }) admin: AdminImpersonationParty | null;
  @Field(() => AdminImpersonationParty, { nullable: true, description: 'مالك المنصّة اللي الجلسة بهويته' }) owner: AdminImpersonationParty | null;
  @Field(() => String, { description: 'النطاق الفرعي للمنصّة وقت الطلب' }) subdomain: string;
  @Field(() => String) reason: string;
  @Field(() => String, { description: 'pending · unused · active · ended' }) state: string;
  @Field(() => String, { nullable: true }) ip: string | null;
  @Field(() => Date, { nullable: true }) requestedAt: Date | null;
  @Field(() => Date, { nullable: true, description: 'لحظة فتح الجلسة بالرابط' }) startedAt: Date | null;
  @Field(() => Date, { nullable: true }) endedAt: Date | null;
}

@ObjectType('AdminImpersonationLogResponse')
export class AdminImpersonationLogResponse extends BaseResponse {
  @Field(() => [AdminImpersonationEntry]) data: AdminImpersonationEntry[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

export const IMPERSONATE_PATH = '/impersonate';

@Resolver()
export class AdminImpersonationResolver {
  constructor(
    private readonly startImpersonationService: StartImpersonationService,
    private readonly findImpersonationGrantsService: FindImpersonationGrantsService,
    private readonly findPlatformForAdminService: FindPlatformForAdminService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_READ)
  @Query(() => AdminImpersonationLogResponse, {
    name: 'impersonationLog',
    description: 'سجلّ جلسات الدعم: من دخل بالنيابة عن من، على أي منصّة، ولماذا — الأحدث أولًا',
  })
  async impersonationLog(
    @Args('input', { type: () => AdminImpersonationLogInput, nullable: true }) input: AdminImpersonationLogInput | null,
  ): Promise<AdminImpersonationLogResponse> {
    const result = await this.findImpersonationGrantsService.execute(input ?? {});
    return { success: true, message: 'تم جلب سجلّ جلسات الدعم', ...result };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_IMPERSONATE)
  @Mutation(() => AdminStartImpersonationResponse, {
    name: 'startPlatformImpersonation',
    description: 'جلسة دعم: رابط لدخول لوحة منصّة بهوية مالكها — مؤقّتة، مقيّدة، ومسجّلة باسم المشرف',
  })
  async startPlatformImpersonation(
    @Args('input') input: AdminStartImpersonationInput,
    @CurrentUser('_id') adminId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Context() ctx: GatewayContext,
  ): Promise<AdminStartImpersonationResponse> {
    const platform = await this.findPlatformForAdminService.execute(input.platform);
    const owner = platform?.owner as { _id?: unknown } | undefined;
    if (!platform || !owner) throw new NotFoundException('المنصّة غير موجودة');

    const { code, expiresAt } = await this.startImpersonationService.execute({
      actor: { userId: adminId, isSuperAdmin: admin.isSuperAdmin },
      platform: { _id: String(platform._id), subdomain: platform.subdomain, owner: String(owner._id ?? owner) },
      reason: input.reason,
      ip: ctx.req?.ip ?? null,
    });

    const origin = (process.env.DASHBOARD_ORIGIN || 'http://localhost:3000').replace(/\/$/, '');
    return { success: true, message: 'تم إنشاء رابط جلسة الدعم', url: `${origin}${IMPERSONATE_PATH}#code=${code}`, expiresAt };
  }
}
