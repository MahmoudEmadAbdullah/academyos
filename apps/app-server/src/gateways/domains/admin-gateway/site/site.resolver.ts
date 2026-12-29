import { UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { ManageFaqService } from 'src/domains/site/faq/services';
import { FaqCategoryDocument, FaqItemDocument } from 'src/domains/site/faq/schemas/faq.schema';
import { faqPages } from 'src/domains/site/faq/services/manage-faq.service';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { FAQ_PAGES } from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminSiteText')
export class AdminSiteText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@InputType('AdminSiteTextInput')
export class AdminSiteTextInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(2000) ar: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(2000) en: string;
}

@ObjectType('AdminFaqCategory')
export class AdminFaqCategory {
  @Field(() => String) key: string;
  @Field(() => AdminSiteText) title: AdminSiteText;
  @Field(() => [String], { description: 'home · pricing' }) pages: string[];
  @Field(() => Int) order: number;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminFaqItem')
export class AdminFaqItem {
  @Field(() => String) key: string;
  @Field(() => String) category: string;
  @Field(() => AdminSiteText) question: AdminSiteText;
  @Field(() => AdminSiteText) answer: AdminSiteText;
  @Field(() => Int) order: number;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminSiteFaqResponse')
export class AdminSiteFaqResponse extends BaseResponse {
  @Field(() => [AdminFaqCategory]) categories: AdminFaqCategory[];
  @Field(() => [AdminFaqItem]) items: AdminFaqItem[];
}

@ObjectType('AdminFaqCategoryResponse')
export class AdminFaqCategoryResponse extends BaseResponse {
  @Field(() => AdminFaqCategory) category: AdminFaqCategory;
}

@ObjectType('AdminFaqItemResponse')
export class AdminFaqItemResponse extends BaseResponse {
  @Field(() => AdminFaqItem) item: AdminFaqItem;
}

@InputType('AdminSaveFaqCategoryInput')
export class AdminSaveFaqCategoryInput {
  @Field(() => String, { description: 'موجود = تعديل، جديد = إنشاء' }) @IsString() @IsNotEmpty() @MaxLength(60)
  key: string;

  @Field(() => AdminSiteTextInput) @ValidateNested() @Type(() => AdminSiteTextInput)
  title: AdminSiteTextInput;

  @Field(() => [String], { nullable: true, description: 'home · pricing — غيابه مابيغيّرش الموجود' })
  @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(FAQ_PAGES.length) @IsIn([...FAQ_PAGES], { each: true })
  pages?: string[] | null;

  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
  @Field(() => Boolean, { nullable: true, description: 'إنشاء صريح — مفتاح موجود بيترفض' }) @IsOptional() @IsBoolean() create?: boolean | null;
}

@InputType('AdminSaveFaqItemInput')
export class AdminSaveFaqItemInput {
  @Field(() => String, { description: 'موجود = تعديل، جديد = إنشاء' }) @IsString() @IsNotEmpty() @MaxLength(60)
  key: string;

  @Field(() => String, { description: 'مفتاح التبويب' }) @IsString() @IsNotEmpty() @MaxLength(60)
  category: string;

  @Field(() => AdminSiteTextInput) @ValidateNested() @Type(() => AdminSiteTextInput)
  question: AdminSiteTextInput;

  @Field(() => AdminSiteTextInput) @ValidateNested() @Type(() => AdminSiteTextInput)
  answer: AdminSiteTextInput;

  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
  @Field(() => Boolean, { nullable: true, description: 'إنشاء صريح — مفتاح موجود بيترفض' }) @IsOptional() @IsBoolean() create?: boolean | null;
}

const toCategory = (row: FaqCategoryDocument): AdminFaqCategory => ({
  key: row.key,
  title: row.title,
  pages: faqPages(row.pages),
  order: row.order ?? 0,
  active: Boolean(row.active),
  createdAt: row.createdAt ?? null,
});

const toItem = (row: FaqItemDocument): AdminFaqItem => ({
  key: row.key,
  category: row.category,
  question: row.question,
  answer: row.answer,
  order: row.order ?? 0,
  active: Boolean(row.active),
  createdAt: row.createdAt ?? null,
});

@Resolver()
export class AdminSiteResolver {
  constructor(private readonly manageFaqService: ManageFaqService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_READ)
  @Query(() => AdminSiteFaqResponse, { name: 'siteFaq', description: 'كل التبويبات والأسئلة — الموقوف كمان' })
  async siteFaq(): Promise<AdminSiteFaqResponse> {
    const [categories, items] = await Promise.all([
      this.manageFaqService.findAllCategories(),
      this.manageFaqService.findAllItems(),
    ]);
    return {
      success: true,
      message: 'تم جلب الأسئلة',
      categories: categories.map(toCategory),
      items: items.map(toItem),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminFaqCategoryResponse, { name: 'saveFaqCategory' })
  async saveFaqCategory(@Args('input') input: AdminSaveFaqCategoryInput): Promise<AdminFaqCategoryResponse> {
    return { success: true, message: 'تم حفظ القسم', category: toCategory(await this.manageFaqService.saveCategory(input)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => AdminFaqItemResponse, { name: 'saveFaqItem' })
  async saveFaqItem(@Args('input') input: AdminSaveFaqItemInput): Promise<AdminFaqItemResponse> {
    return { success: true, message: 'تم حفظ السؤال', item: toItem(await this.manageFaqService.saveItem(input)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteFaqCategory', description: 'القسم اللي فيه أسئلة مابيتمسحش' })
  async deleteFaqCategory(@Args('key') key: string): Promise<BaseResponse> {
    await this.manageFaqService.removeCategory(key);
    return { success: true, message: 'تم حذف القسم' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.BILLING_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteFaqItem' })
  async deleteFaqItem(@Args('key') key: string): Promise<BaseResponse> {
    await this.manageFaqService.removeItem(key);
    return { success: true, message: 'تم حذف السؤال' };
  }
}
