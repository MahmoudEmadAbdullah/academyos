import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminCountry } from '../../../metadata/countries/models/country.model';
import { AdminCurrency } from '../../../metadata/currencies/models/currency.model';
import { AdminLanguage } from '../../../metadata/languages/models/language.model';
import { PlatformPermissionStatus, PlatformRoleKey, PlatformStatus } from '@academyos/enums';

@ObjectType('AdminPlatformOwner')
export class AdminPlatformOwner {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => String, { nullable: true }) phone?: string | null;
}

@ObjectType('AdminPlatformSettings')
export class AdminPlatformSettings {
  @Field(() => AdminCountry, { nullable: true }) country?: AdminCountry | null;
  @Field(() => AdminCurrency, { nullable: true }) currency?: AdminCurrency | null;
}

@ObjectType('AdminPlatformLogo')
export class AdminPlatformLogo {
  @Field(() => String, { nullable: true }) fileUrl?: string | null;
}

@ObjectType('AdminPlatformPlanName')
export class AdminPlatformPlanName {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('AdminPlatformSubscriptionBrief')
export class AdminPlatformSubscriptionBrief {
  @Field(() => String) planKey: string;
  @Field(() => AdminPlatformPlanName) planName: AdminPlatformPlanName;
  @Field(() => String, { description: 'paid · trial · expired' }) state: string;
  @Field(() => Date) endsAt: Date;
  @Field(() => Int) daysLeft: number;
}

@ObjectType('AdminPlatformCounts')
export class AdminPlatformCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) active: number;
  @Field(() => Int) suspended: number;
}

@ObjectType('AdminPlatform')
export class AdminPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => AdminPlatformOwner, { nullable: true }) owner?: AdminPlatformOwner;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => String) url: string;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => PlatformStatus) status: PlatformStatus;
  @Field(() => Boolean, { nullable: true, description: 'منصّة داخلية لفريق أكاديمي أو إس' }) internal?: boolean | null;
  @Field(() => AdminPlatformLogo, { nullable: true }) logo?: AdminPlatformLogo | null;
  @Field(() => AdminPlatformSettings) settings: AdminPlatformSettings;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => AdminPlatformSubscriptionBrief, { nullable: true, description: 'في القايمة ولمن معه billing.read — null لمنصّة من غير اشتراك' })
  subscription?: AdminPlatformSubscriptionBrief | null;
}

@ObjectType('AdminPlatformResponse')
export class AdminPlatformResponse extends BaseResponse {
  @Field(() => AdminPlatform) platform: AdminPlatform;
}

@ObjectType('AdminPlatformsResponse')
export class AdminPlatformsResponse extends BaseResponse {
  @Field(() => [AdminPlatform]) data: AdminPlatform[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
  @Field(() => AdminPlatformCounts, { nullable: true, description: 'عدد المنصّات لكل حالة — من غير فلتر' }) counts?: AdminPlatformCounts | null;
}

@ObjectType('AdminPlatformDomain')
export class AdminPlatformDomain {
  @Field(() => ID) _id: string;
  @Field(() => String) domain: string;
  @Field(() => Boolean) verified: boolean;
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Boolean) primary: boolean;
  @Field(() => Boolean) ssl: boolean;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('AdminPlatformDomainsResponse')
export class AdminPlatformDomainsResponse extends BaseResponse {
  @Field(() => [AdminPlatformDomain]) data: AdminPlatformDomain[];
}

@ObjectType('AdminPlatformMemberRole')
export class AdminPlatformMemberRole {
  @Field(() => ID) _id: string;
  @Field(() => PlatformRoleKey, { nullable: true }) key: PlatformRoleKey | null;
  @Field(() => String) title: string;
}

@ObjectType('AdminPlatformMember')
export class AdminPlatformMember {
  @Field(() => ID) _id: string;
  @Field(() => AdminPlatformOwner) user: AdminPlatformOwner;
  @Field(() => AdminPlatformMemberRole) role: AdminPlatformMemberRole;
  @Field(() => PlatformPermissionStatus) status: PlatformPermissionStatus;
  @Field(() => Date, { nullable: true }) acceptedAt: Date | null;
}

@ObjectType('AdminPlatformMembersResponse')
export class AdminPlatformMembersResponse extends BaseResponse {
  @Field(() => [AdminPlatformMember]) data: AdminPlatformMember[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminPlatformLanguage')
export class AdminPlatformLanguage {
  @Field(() => ID) _id: string;
  @Field(() => AdminLanguage) language: AdminLanguage;
  @Field(() => String) locale: string;
  @Field(() => Boolean) isDefault: boolean;
  @Field(() => Boolean) published: boolean;
}

@ObjectType('AdminPlatformLanguagesResponse')
export class AdminPlatformLanguagesResponse extends BaseResponse {
  @Field(() => [AdminPlatformLanguage]) data: AdminPlatformLanguage[];
}

@ObjectType('AdminMediaUsage')
export class AdminMediaUsage {
  @Field(() => Float) usedBytes: number;
  @Field(() => Float, { nullable: true }) quotaBytes: number | null;
  @Field(() => Int) files: number;
}

@ObjectType('AdminMediaUsageResponse')
export class AdminMediaUsageResponse extends BaseResponse {
  @Field(() => AdminMediaUsage) usage: AdminMediaUsage;
}
