import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import 'src/gateways/shared/graphql/billing-enums';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DeletePromoCodeService,
  FindPromoCodesPageService,
  SavePromoCodeService,
  SetPromoCodeActiveService,
} from 'src/domains/billing/admin-billing/services';
import { promoState } from 'src/domains/billing/promo-codes/utils/promo-code.util';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import { AdminScope, PromoDiscountKind, PromoState, SubscriptionPeriod } from '@academyos/enums';

@InputType('AdminFindPromoCodesInput')
export class AdminFindPromoCodesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'الكود أو وصفه' })
  @IsOptional() @IsString() @MaxLength(60)
  search?: string;

  @Field(() => PromoState, { nullable: true })
  @IsOptional() @IsEnum(PromoState)
  state?: PromoState;
}

@InputType('AdminSavePromoCodeInput')
export class AdminSavePromoCodeInput {
  @Field(() => ID, { nullable: true, description: 'موجود = تعديل' })
  @IsOptional() @IsMongoId()
  id?: string | null;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(40)
  code: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200)
  description?: string | null;

  @Field(() => PromoDiscountKind) @IsEnum(PromoDiscountKind)
  kind: PromoDiscountKind;

  @Field(() => Int, { description: 'نسبة، أو مبلغ بأصغر وحدة' }) @IsInt() @Min(1)
  value: number;

  @Field(() => [String], { nullable: true, description: 'مفاتيح باقات — فاضية = الكل' })
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(40, { each: true })
  plans?: string[] | null;

  @Field(() => [SubscriptionPeriod], { nullable: true, description: 'فاضية = كل الفترات' })
  @IsOptional() @IsArray() @ArrayMaxSize(3) @IsEnum(SubscriptionPeriod, { each: true })
  periods?: SubscriptionPeriod[] | null;

  @Field(() => Int, { nullable: true, description: 'null = من غير سقف' }) @IsOptional() @IsInt() @Min(1)
  maxUses?: number | null;

  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate()
  startsAt?: Date | null;

  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate()
  endsAt?: Date | null;
}

@InputType('AdminSetPromoCodeActiveInput')
export class AdminSetPromoCodeActiveInput {
  @Field(() => ID) @IsMongoId()
  id: string;

  @Field(() => Boolean) @IsBoolean()
  active: boolean;
}

@ObjectType('AdminPromoCode')
export class AdminPromoCode {
  @Field(() => ID) _id: string;
  @Field(() => String) code: string;
  @Field(() => String) description: string;
  @Field(() => PromoDiscountKind) kind: PromoDiscountKind;
  @Field(() => Int) value: number;
  @Field(() => [String]) plans: string[];
  @Field(() => [SubscriptionPeriod]) periods: SubscriptionPeriod[];
  @Field(() => Int, { nullable: true }) maxUses: number | null;
  @Field(() => Int) usedCount: number;
  @Field(() => Date, { nullable: true }) startsAt: Date | null;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => PromoState, { description: 'من التواريخ والعدّاد — مش مخزّنة' }) state: PromoState;
  @Field(() => Boolean, { description: 'اتستعمل — الكود والنوع والقيمة مقفولين' }) locked: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminPromoCodesResponse')
export class AdminPromoCodesResponse extends BaseResponse {
  @Field(() => [AdminPromoCode]) data: AdminPromoCode[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminPromoCodeResponse')
export class AdminPromoCodeResponse extends BaseResponse {
  @Field(() => AdminPromoCode) promoCode: AdminPromoCode;
}

interface PromoRow {
  _id: unknown;
  code: string;
  description?: string;
  kind: PromoDiscountKind;
  value: number;
  plans?: string[];
  periods?: SubscriptionPeriod[];
  maxUses?: number | null;
  usedCount?: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
  active: boolean;
  createdAt?: Date;
}

const toAdminPromoCode = (row: PromoRow, now = new Date()): AdminPromoCode => {
  const usedCount = row.usedCount ?? 0;
  return {
    _id: String(row._id),
    code: row.code,
    description: row.description ?? '',
    kind: row.kind,
    value: row.value,
    plans: row.plans ?? [],
    periods: row.periods ?? [],
    maxUses: row.maxUses ?? null,
    usedCount,
    startsAt: row.startsAt ?? null,
    endsAt: row.endsAt ?? null,
    active: Boolean(row.active),
    state: promoState({ ...row, usedCount }, now),
    locked: usedCount > 0,
    createdAt: row.createdAt ?? null,
  };
};

@Resolver()
export class AdminPromoCodesResolver {
  constructor(
    private readonly findPromoCodesPageService: FindPromoCodesPageService,
    private readonly savePromoCodeService: SavePromoCodeService,
    private readonly setPromoCodeActiveService: SetPromoCodeActiveService,
    private readonly deletePromoCodeService: DeletePromoCodeService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminPromoCodesResponse, { name: 'promoCodes', description: 'أكواد الخصم — الأحدث أولًا' })
  async promoCodes(
    @Args('input', { type: () => AdminFindPromoCodesInput, nullable: true }) input: AdminFindPromoCodesInput | null,
  ): Promise<AdminPromoCodesResponse> {
    const result = await this.findPromoCodesPageService.execute({
      search: input?.search ?? null,
      state: input?.state ?? null,
      page: input?.page,
      limit: input?.limit,
    });
    return {
      success: true,
      message: 'تم جلب أكواد الخصم',
      data: result.data.map((row) => toAdminPromoCode(row)),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminPromoCodeResponse, {
    name: 'savePromoCode',
    description: 'إنشاء كود أو تعديله — الكود والنوع والقيمة مقفولين بعد أول استخدام',
  })
  async savePromoCode(
    @Args('input') input: AdminSavePromoCodeInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminPromoCodeResponse> {
    const promo = await this.savePromoCodeService.execute({ ...input, adminId: String(adminId) });
    return { success: true, message: input.id ? 'تم حفظ كود الخصم' : 'تم إنشاء كود الخصم', promoCode: toAdminPromoCode(promo) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminPromoCodeResponse, { name: 'setPromoCodeActive', description: 'إيقاف كود أو تشغيله — بيسري فورًا' })
  async setPromoCodeActive(@Args('input') input: AdminSetPromoCodeActiveInput): Promise<AdminPromoCodeResponse> {
    const promo = await this.setPromoCodeActiveService.execute(input.id, input.active);
    return { success: true, message: input.active ? 'تم تشغيل كود الخصم' : 'تم إيقاف كود الخصم', promoCode: toAdminPromoCode(promo) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'deletePromoCode', description: 'حذف منطقي — سجلّ الاستخدام فاضل' })
  async deletePromoCode(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.deletePromoCodeService.execute(id);
    return { success: true, message: 'تم حذف كود الخصم' };
  }
}
