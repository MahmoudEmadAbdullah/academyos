import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsBoolean, IsMongoId, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../../shared/models/pagination.model';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

@InputType('AdminFindUsersInput')
export class AdminFindUsersInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'اسم أو بريد أو تليفون' })
  @IsOptional() @IsString() @MaxLength(80)
  search?: string;

  @Field(() => String, { nullable: true, description: 'تاريخ التسجيل من — YYYY-MM-DD بتوقيت القاهرة' })
  @IsOptional() @Matches(DAY)
  from?: string;

  @Field(() => String, { nullable: true, description: 'تاريخ التسجيل إلى — YYYY-MM-DD' })
  @IsOptional() @Matches(DAY)
  to?: string;

  @Field(() => Boolean, { nullable: true, description: 'true = الداخليون بس · false = الخارجيون بس' })
  @IsOptional() @IsBoolean()
  internal?: boolean;
}

@InputType('AdminSetUserInternalInput')
export class AdminSetUserInternalInput {
  @Field(() => ID) @IsMongoId() user: string;
  @Field(() => Boolean) @IsBoolean() internal: boolean;
}

@ObjectType('AdminListedUserUtm')
export class AdminListedUserUtm {
  @Field(() => String, { nullable: true }) source: string | null;
  @Field(() => String, { nullable: true }) medium: string | null;
  @Field(() => String, { nullable: true }) campaign: string | null;
  @Field(() => String, { nullable: true }) content: string | null;
  @Field(() => String, { nullable: true }) term: string | null;
  @Field(() => String, { nullable: true }) adset: string | null;
}

@ObjectType('AdminListedUser')
export class AdminListedUser {
  @Field(() => ID) _id: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) avatarUrl: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => Boolean) emailVerified: boolean;
  @Field(() => Boolean) phoneVerified: boolean;
  @Field(() => Boolean) blocked: boolean;
  @Field(() => Boolean, { description: 'عليه دور إداري' }) isAdmin: boolean;
  @Field(() => Boolean, { description: 'من فريق أكاديمي أو إس — علامة فرز، مش صلاحية' }) internal: boolean;
  @Field(() => Int, { description: 'عدد المنصّات اللي يملكها' }) platforms: number;
  @Field(() => String, { nullable: true, description: 'google · facebook · github — null = سجّل بمعرّفه مباشرةً' }) provider: string | null;
  @Field(() => String, { nullable: true, description: 'web · mobile' }) registerSource: string | null;
  @Field(() => AdminListedUserUtm, { nullable: true }) utm: AdminListedUserUtm | null;
  @Field(() => Int, { nullable: true, description: 'رصيد المحفظة بأصغر وحدة — null من غير صلاحية الفوترة' }) balanceMinor: number | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => Date, { nullable: true }) lastSeen: Date | null;
}

@ObjectType('AdminListedUsersResponse')
export class AdminListedUsersResponse extends BaseResponse {
  @Field(() => [AdminListedUser]) data: AdminListedUser[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminAttributionValue')
export class AdminAttributionValue {
  @Field(() => String) value: string;
  @Field(() => Int) count: number;
}

@ObjectType('AdminAttributionParam')
export class AdminAttributionParam {
  @Field(() => String, { description: 'source · medium · campaign' }) key: string;
  @Field(() => Int, { description: 'مستخدمون الخانة دي متعبّية عندهم' }) tagged: number;
  @Field(() => Int, { description: 'عدد القيم المختلفة' }) distinct: number;
  @Field(() => [AdminAttributionValue], { description: 'أكتر القيم — الباقي في `tagged` بس' }) values: AdminAttributionValue[];
}

@ObjectType('AdminAttributionFlow')
export class AdminAttributionFlow {
  @Field(() => String, { nullable: true }) source: string | null;
  @Field(() => String, { nullable: true }) medium: string | null;
  @Field(() => String, { nullable: true }) campaign: string | null;
  @Field(() => Int) count: number;
}

@ObjectType('AdminUsersAttributionResponse')
export class AdminUsersAttributionResponse extends BaseResponse {
  @Field(() => Int) total: number;
  @Field(() => Int, { description: 'عدد منصّات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalPlatforms: number;
  @Field(() => Int, { description: 'عدد حسابات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalUsers: number;
  @Field(() => Int, { description: 'جم من رابط حملة بمصدر معروف' }) attributed: number;
  @Field(() => [AdminAttributionValue], { description: 'منصّة التسجيل: web · mobile' }) registerSources: AdminAttributionValue[];
  @Field(() => [AdminAttributionParam]) params: AdminAttributionParam[];
  @Field(() => [AdminAttributionFlow], { description: 'مصدر ← وسيط ← حملة' }) flows: AdminAttributionFlow[];
}
