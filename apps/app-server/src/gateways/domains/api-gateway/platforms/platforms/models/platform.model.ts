import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiMedia } from '../../../media/media/models/media.model';
import { ApiCountry } from '../../../metadata/countries/models/country.model';
import { ApiCurrency } from '../../../metadata/currencies/models/currency.model';
import { CenterFeature, PlatformAction, PlatformRoleKey, PlatformStatus } from '@academyos/enums';

registerEnumType(CenterFeature, { name: 'ApiCenterFeature' });

@ObjectType('ApiPlatformSettings')
export class ApiPlatformSettings {
  @Field(() => ApiCountry, { nullable: true }) country?: ApiCountry | null;
  @Field(() => ApiCurrency, { nullable: true }) currency?: ApiCurrency | null;
}

@ObjectType('ApiPlatformThemeSummary')
export class ApiPlatformThemeSummary {
  @Field(() => String, { nullable: true }) themeName: string | null;
  @Field(() => Date, { nullable: true }) lastPublishedAt: Date | null;
}

@ObjectType('ApiPlatformStats')
export class ApiPlatformStats {
  @Field(() => Int) students: number;
  @Field(() => Int, { description: 'الكورسات المنشورة' }) courses: number;
  @Field(() => Int, { nullable: true, description: 'إيراد آخر ٣٠ يوم بالوحدة الصغرى — للمالك بس' })
  revenue30dMinor: number | null;
}

@ObjectType('ApiPlatform')
export class ApiPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) owner: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => String) url: string;
  @Field(() => Date, { nullable: true }) subdomainChangedAt?: Date | null;
  @Field(() => ApiMedia, { nullable: true }) logo?: ApiMedia | null;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => PlatformStatus) status: PlatformStatus;
  @Field(() => ApiPlatformSettings) settings: ApiPlatformSettings;
  @Field(() => [CenterFeature], { nullable: true, description: 'مزايا السنتر المقفولة — الغايب شغّال' }) disabledFeatures?: CenterFeature[] | null;
  @Field(() => ApiPlatformThemeSummary, {
    nullable: true,
    description: 'حالة القالب — بتتحسب في myPlatforms بس',
  })
  theme?: ApiPlatformThemeSummary | null;

  @Field(() => ApiPlatformStats, { nullable: true, description: 'أرقام الكارت — بتتحسب في myPlatforms بس' })
  stats?: ApiPlatformStats | null;

  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('ApiPlatformAccess')
export class ApiPlatformAccess {
  @Field(() => ID) roleId: string;
  @Field(() => PlatformRoleKey, { nullable: true }) roleKey: PlatformRoleKey | null;
  @Field(() => String) roleTitle: string;
  @Field(() => Boolean) isOwner: boolean;
  @Field(() => [PlatformAction]) actions: PlatformAction[];
  @Field(() => [ID], { nullable: true, description: '`null` = كل المنصّة' }) scopedCourses?: string[] | null;
}

@ObjectType('ApiPlatformResponse')
export class ApiPlatformResponse extends BaseResponse {
  @Field(() => ApiPlatform) platform: ApiPlatform;
  @Field(() => ApiPlatformAccess, { nullable: true }) access?: ApiPlatformAccess | null;
}

@ObjectType('ApiPlatformListResponse')
export class ApiPlatformListResponse extends BaseResponse {
  @Field(() => [ApiPlatform]) data: ApiPlatform[];
}

@ObjectType('ApiSubdomainCheckResponse')
export class ApiSubdomainCheckResponse extends BaseResponse {
  @Field(() => String) subdomain: string;
  @Field(() => Boolean) available: boolean;
}

@ObjectType('ApiPlatformActionEntry')
export class ApiPlatformActionEntry {
  @Field(() => PlatformAction) action: PlatformAction;
  @Field(() => String) description: string;
}
@ObjectType('ApiPlatformActionDomain')
export class ApiPlatformActionDomain {
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [ApiPlatformActionEntry]) actions: ApiPlatformActionEntry[];
}
@ObjectType('ApiPlatformActionGroup')
export class ApiPlatformActionGroup {
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [ApiPlatformActionDomain]) domains: ApiPlatformActionDomain[];
}
@ObjectType('ApiPlatformActionsResponse')
export class ApiPlatformActionsResponse extends BaseResponse {
  @Field(() => [ApiPlatformActionGroup]) data: ApiPlatformActionGroup[];
}
