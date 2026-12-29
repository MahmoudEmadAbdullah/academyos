import { UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsString, MaxLength, ValidateNested } from 'class-validator';
import { FindLegalPagesService, SaveLegalPageService } from 'src/domains/site/admin-site/services';
import { FindLegalPageService } from 'src/domains/site/legal-pages/services';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { LEGAL_BODY_MAX, LEGAL_LEAD_MAX, LEGAL_SECTIONS_MAX, LEGAL_TITLE_MAX } from 'src/shared/constants';
import { AdminSiteText } from './site.resolver';
import { LEGAL_PAGE_KEYS, LegalPageKey } from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminLegalSection')
export class AdminLegalSection {
  @Field(() => AdminSiteText) title: AdminSiteText;
  @Field(() => AdminSiteText) body: AdminSiteText;
}

@ObjectType('AdminLegalEditor')
export class AdminLegalEditor {
  @Field(() => String) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('AdminLegalPage')
export class AdminLegalPage {
  @Field(() => String) key: string;
  @Field(() => AdminSiteText) title: AdminSiteText;
  @Field(() => AdminSiteText, { nullable: true }) headline: AdminSiteText | null;
  @Field(() => AdminSiteText, { nullable: true }) lead: AdminSiteText | null;
  @Field(() => [AdminLegalSection], { nullable: true, description: 'فاضي في القايمة — المتن في legalPage بس' }) sections: AdminLegalSection[] | null;
  @Field(() => Int) sectionsCount: number;
  @Field(() => Date, { description: '«آخر تحديث» المعروض للزوّار' }) contentUpdatedAt: Date;
  @Field(() => AdminLegalEditor, { nullable: true }) updatedBy: AdminLegalEditor | null;
}

@ObjectType('AdminLegalPagesResponse')
export class AdminLegalPagesResponse extends BaseResponse {
  @Field(() => [AdminLegalPage]) pages: AdminLegalPage[];
}

@ObjectType('AdminLegalPageResponse')
export class AdminLegalPageResponse extends BaseResponse {
  @Field(() => AdminLegalPage) page: AdminLegalPage;
}

@InputType('AdminLegalTextInput')
export class AdminLegalTextInput {
  @Field(() => String) @IsString() @MaxLength(LEGAL_BODY_MAX) ar: string;
  @Field(() => String) @IsString() @MaxLength(LEGAL_BODY_MAX) en: string;
}

@InputType('AdminLegalSectionInput')
export class AdminLegalSectionInput {
  @Field(() => AdminLegalTextInput) @ValidateNested() @Type(() => AdminLegalTextInput) title: AdminLegalTextInput;
  @Field(() => AdminLegalTextInput) @ValidateNested() @Type(() => AdminLegalTextInput) body: AdminLegalTextInput;
}

@InputType('AdminSaveLegalPageInput')
export class AdminSaveLegalPageInput {
  @Field(() => String, { description: LEGAL_PAGE_KEYS.join(' · ') }) @IsIn([...LEGAL_PAGE_KEYS]) key: LegalPageKey;
  @Field(() => AdminLegalTextInput) @ValidateNested() @Type(() => AdminLegalTextInput) title: AdminLegalTextInput;
  @Field(() => AdminLegalTextInput) @ValidateNested() @Type(() => AdminLegalTextInput) headline: AdminLegalTextInput;
  @Field(() => AdminLegalTextInput) @ValidateNested() @Type(() => AdminLegalTextInput) lead: AdminLegalTextInput;

  @Field(() => [AdminLegalSectionInput], { description: 'الأقسام بترتيبها — بتستبدل الموجود كله' })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(LEGAL_SECTIONS_MAX) @ValidateNested({ each: true }) @Type(() => AdminLegalSectionInput)
  sections: AdminLegalSectionInput[];
}

type Text = { ar: string; en: string };
type PageDoc = {
  key: string;
  title: Text;
  headline?: Text;
  lead?: Text;
  sections?: { title: Text; body?: Text }[];
  contentUpdatedAt: Date;
  updatedBy?: unknown;
};

const toPage = (row: PageDoc, full: boolean): AdminLegalPage => {
  const editor = row.updatedBy as { _id?: unknown; fullname?: string } | null;
  return {
    key: row.key,
    title: row.title,
    headline: full ? (row.headline ?? null) : null,
    lead: full ? (row.lead ?? null) : null,
    sections: full ? (row.sections ?? []).map((section) => ({ title: section.title, body: section.body ?? { ar: '', en: '' } })) : null,
    sectionsCount: row.sections?.length ?? 0,
    contentUpdatedAt: row.contentUpdatedAt,
    updatedBy: editor && typeof editor === 'object' && editor._id ? { _id: String(editor._id), name: editor.fullname ?? '' } : null,
  };
};

@Resolver()
export class AdminLegalPagesResolver {
  constructor(
    private readonly findLegalPagesService: FindLegalPagesService,
    private readonly findLegalPageService: FindLegalPageService,
    private readonly saveLegalPageService: SaveLegalPageService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SITE_READ)
  @Query(() => AdminLegalPagesResponse, { name: 'legalPages', description: 'الصفحات القانونية من غير متنها' })
  async legalPages(): Promise<AdminLegalPagesResponse> {
    const rows = await this.findLegalPagesService.execute();
    return { success: true, message: 'تم جلب الصفحات', pages: rows.map((row) => toPage(row as never, false)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SITE_READ)
  @Query(() => AdminLegalPageResponse, { name: 'legalPage', description: 'صفحة قانونية كاملة للتعديل' })
  async legalPage(@Args('key', { type: () => String }) key: string): Promise<AdminLegalPageResponse> {
    const valid = (LEGAL_PAGE_KEYS as readonly string[]).includes(key);
    const row = await this.findLegalPageService.execute((valid ? key : '') as LegalPageKey);
    await row.populate({ path: 'updatedBy', select: 'fullname' });
    return { success: true, message: 'تم جلب الصفحة', page: toPage(row as never, true) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SITE_WRITE)
  @Mutation(() => AdminLegalPageResponse, { name: 'saveLegalPage', description: 'حفظ الصفحة كاملة — اللغتان إجباريتان لكل قسم' })
  async saveLegalPage(@Args('input') input: AdminSaveLegalPageInput, @CurrentUser('_id') adminId: string): Promise<AdminLegalPageResponse> {
    const row = await this.saveLegalPageService.execute(input, String(adminId));
    await row.populate({ path: 'updatedBy', select: 'fullname' });
    return { success: true, message: 'تم حفظ الصفحة', page: toPage(row as never, true) };
  }
}
