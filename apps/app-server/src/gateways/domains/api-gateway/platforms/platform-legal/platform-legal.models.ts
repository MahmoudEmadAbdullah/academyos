import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { PLATFORM_LEGAL_LIMITS } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PLATFORM_LEGAL_KEYS } from '@academyos/constants';

@ObjectType('ApiPlatformLegalSection')
export class ApiPlatformLegalSection {
  @Field(() => ID, { description: 'ثابت — الترجمة مربوطة بيه' }) id: string;
  @Field(() => String) title: string;
  @Field(() => String, { description: 'نصّ: سطر فاضي = فقرة، «- » = بند' }) body: string;
}

@ObjectType('ApiPlatformLegalEditor')
export class ApiPlatformLegalEditor {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('ApiPlatformLegalPage')
export class ApiPlatformLegalPage {
  @Field(() => String) key: string;
  @Field(() => Boolean) published: boolean;
  @Field(() => String) title: string;
  @Field(() => String) headline: string;
  @Field(() => String) lead: string;
  @Field(() => [ApiPlatformLegalSection]) sections: ApiPlatformLegalSection[];
  @Field(() => Date, { description: '«آخر تحديث» — بيتغيّر مع النصّ بس' }) contentUpdatedAt: Date;
  @Field(() => ApiPlatformLegalEditor, { nullable: true }) updatedBy: ApiPlatformLegalEditor | null;
}

@ObjectType('ApiPlatformLegalRow')
export class ApiPlatformLegalRow {
  @Field(() => String, { description: 'privacy · terms' }) key: string;
  @Field(() => String, { description: 'المسار في الستورفرونت' }) href: string;
  @Field(() => ApiPlatformLegalPage, { nullable: true }) page: ApiPlatformLegalPage | null;
}

@ObjectType('ApiPlatformLegalPagesResponse')
export class ApiPlatformLegalPagesResponse extends BaseResponse {
  @Field(() => [ApiPlatformLegalRow]) pages: ApiPlatformLegalRow[];
  @Field(() => String, { description: 'لغة المنصّة الأصلية — لغة النصّ في المحرّر' }) locale: string;
}

@ObjectType('ApiPlatformLegalPageResponse')
export class ApiPlatformLegalPageResponse extends BaseResponse {
  @Field(() => ApiPlatformLegalPage) page: ApiPlatformLegalPage;
}

@ObjectType('ApiPlatformLegalDraftSection')
export class ApiPlatformLegalDraftSection {
  @Field(() => String) title: string;
  @Field(() => String) body: string;
}

@ObjectType('ApiPlatformLegalTemplateResponse')
export class ApiPlatformLegalTemplateResponse extends BaseResponse {
  @Field(() => String) title: string;
  @Field(() => String) headline: string;
  @Field(() => String) lead: string;
  @Field(() => [ApiPlatformLegalDraftSection]) sections: ApiPlatformLegalDraftSection[];
}

@InputType('ApiPlatformLegalSectionInput')
export class ApiPlatformLegalSectionInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = قسم جديد' }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(PLATFORM_LEGAL_LIMITS.title) title: string;
  @Field(() => String) @IsString() @MaxLength(PLATFORM_LEGAL_LIMITS.body) body: string;
}

@InputType('ApiSavePlatformLegalPageInput')
export class ApiSavePlatformLegalPageInput {
  @Field(() => String, { description: 'privacy · terms' }) @IsIn(PLATFORM_LEGAL_KEYS) key: (typeof PLATFORM_LEGAL_KEYS)[number];
  @Field(() => String) @IsString() @MaxLength(PLATFORM_LEGAL_LIMITS.title) title: string;
  @Field(() => String) @IsString() @MaxLength(PLATFORM_LEGAL_LIMITS.title) headline: string;
  @Field(() => String) @IsString() @MaxLength(PLATFORM_LEGAL_LIMITS.lead) lead: string;
  @Field(() => [ApiPlatformLegalSectionInput])
  @IsArray()
  @ArrayMaxSize(PLATFORM_LEGAL_LIMITS.sections)
  @ValidateNested({ each: true })
  @Type(() => ApiPlatformLegalSectionInput)
  sections: ApiPlatformLegalSectionInput[];
}

@ObjectType('ApiStoreLegalPage')
export class ApiStoreLegalPage {
  @Field(() => String) key: string;
  @Field(() => String) title: string;
  @Field(() => String) headline: string;
  @Field(() => String) lead: string;
  @Field(() => [ApiPlatformLegalSection]) sections: ApiPlatformLegalSection[];
  @Field(() => Date) updatedAt: Date;
}

@ObjectType('ApiStoreLegalPageResponse')
export class ApiStoreLegalPageResponse extends BaseResponse {
  @Field(() => ApiStoreLegalPage, { nullable: true, description: 'فاضي = الصفحة مش منشورة' }) page: ApiStoreLegalPage | null;
}
