import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsBoolean, IsIn, IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';
import { AdminDomainFilter, FindDomainsPageService } from 'src/domains/platforms/admin-platforms/services';
import { RemovePlatformDomainService, TogglePlatformDomainService, VerifyPlatformDomainService } from 'src/domains/platforms/platform-domains/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../../shared/models/pagination.model';
import { AdminScope } from '@academyos/enums';
import { ADMIN_DOMAIN_FILTERS } from '@academyos/constants';

@InputType('AdminFindDomainsInput')
export class AdminFindDomainsInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'verified · unverified · enabled · disabled · ssl · noSsl' })
  @IsOptional() @IsIn([...ADMIN_DOMAIN_FILTERS])
  filter?: AdminDomainFilter;

  @Field(() => String, { nullable: true, description: 'جزء من اسم النطاق' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;
}

@InputType('AdminToggleDomainInput')
export class AdminToggleDomainInput {
  @Field(() => ID) @IsMongoId() domain: string;
  @Field(() => Boolean) @IsBoolean() enabled: boolean;
}

@ObjectType('AdminDomainPlatform')
export class AdminDomainPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
}

@ObjectType('AdminDomainRow')
export class AdminDomainRow {
  @Field(() => ID) _id: string;
  @Field(() => String, { nullable: true }) scid: string | null;
  @Field(() => String) domain: string;
  @Field(() => AdminDomainPlatform, { nullable: true }) platform: AdminDomainPlatform | null;
  @Field(() => Boolean) verified: boolean;
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Boolean) primary: boolean;
  @Field(() => Boolean) ssl: boolean;
  @Field(() => Date, { nullable: true }) verifiedAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminDomainCounts')
export class AdminDomainCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) verified: number;
  @Field(() => Int) unverified: number;
  @Field(() => Int) enabled: number;
  @Field(() => Int) ssl: number;
  @Field(() => Int) primary: number;
}

@ObjectType('AdminDomainsResponse')
export class AdminDomainsResponse extends BaseResponse {
  @Field(() => [AdminDomainRow]) data: AdminDomainRow[];
  @Field(() => AdminDomainCounts) counts: AdminDomainCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminDomainResponse')
export class AdminDomainResponse extends BaseResponse {
  @Field(() => AdminDomainRow, { nullable: true }) domain: AdminDomainRow | null;
}

type DomainDoc = {
  _id: unknown;
  scid?: string | null;
  domain: string;
  platform: unknown;
  verified?: boolean;
  enabled?: boolean;
  primary?: boolean;
  ssl?: boolean;
  verifiedAt?: Date | null;
  createdAt?: Date | null;
};

const toRow = (row: DomainDoc): AdminDomainRow => {
  const platform = row.platform as { _id?: unknown; name?: string; subdomain?: string } | null;
  return {
    _id: String(row._id),
    scid: row.scid ?? null,
    domain: row.domain,
    platform: platform && typeof platform === 'object' && platform.subdomain ? { _id: String(platform._id), name: platform.name ?? '', subdomain: platform.subdomain } : null,
    verified: Boolean(row.verified),
    enabled: Boolean(row.enabled),
    primary: Boolean(row.primary),
    ssl: Boolean(row.ssl),
    verifiedAt: row.verifiedAt ?? null,
    createdAt: row.createdAt ?? null,
  };
};

@Resolver()
export class AdminDomainsResolver {
  constructor(
    private readonly findDomainsPageService: FindDomainsPageService,
    private readonly verifyPlatformDomainService: VerifyPlatformDomainService,
    private readonly togglePlatformDomainService: TogglePlatformDomainService,
    private readonly removePlatformDomainService: RemovePlatformDomainService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminDomainsResponse, { name: 'domains', description: 'نطاقات كل المنصّات — الأحدث أولًا، بعدّادات على الكل' })
  async domains(@Args('input', { type: () => AdminFindDomainsInput, nullable: true }) input: AdminFindDomainsInput | null): Promise<AdminDomainsResponse> {
    const result = await this.findDomainsPageService.execute(input ?? {});
    return { success: true, message: 'تم جلب النطاقات', counts: result.counts, pagination: result.pagination, data: result.data.map((row) => toRow(row as never)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => AdminDomainResponse, { name: 'verifyDomain', description: 'إعادة فحص سجلّ TXT للنطاق — بيتحقّق لو السجلّ موجود' })
  async verifyDomain(@Args('domain', { type: () => ID }) domainId: string): Promise<AdminDomainResponse> {
    const platform = await this.findDomainsPageService.platformOf(domainId);
    const row = await this.verifyPlatformDomainService.execute(domainId, platform);
    return { success: true, message: 'تم التحقّق من النطاق', domain: toRow(row as never) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => AdminDomainResponse, { name: 'toggleDomain', description: 'تفعيل نطاق متحقّق أو تعطيله — الأساسي لا يُعطَّل' })
  async toggleDomain(@Args('input') input: AdminToggleDomainInput): Promise<AdminDomainResponse> {
    const platform = await this.findDomainsPageService.platformOf(input.domain);
    const row = await this.togglePlatformDomainService.execute(input.domain, platform, input.enabled);
    return { success: true, message: input.enabled ? 'تم تفعيل النطاق' : 'تم تعطيل النطاق', domain: toRow(row as never) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => BaseResponse, { name: 'removeDomain', description: 'حذف نطاق من منصّته' })
  async removeDomain(@Args('domain', { type: () => ID }) domainId: string): Promise<BaseResponse> {
    const platform = await this.findDomainsPageService.platformOf(domainId);
    await this.removePlatformDomainService.execute(domainId, platform);
    return { success: true, message: 'تم حذف النطاق' };
  }
}
