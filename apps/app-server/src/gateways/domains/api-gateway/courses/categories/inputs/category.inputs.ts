import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CATEGORY_ICONS, SCHOOL_STAGES } from 'src/shared/constants';
import { CATEGORY_LIMITS } from '@academyos/constants';
import { CourseCatalogPreset } from '@academyos/enums';

@InputType('ApiSaveCourseCategoryInput')
export class ApiSaveCourseCategoryInput {
  @Field(() => ID, { nullable: true, description: 'تصنيف موجود — الغايب = جديد' })
  @IsOptional() @IsString() id?: string | null;

  @Field(() => ID, { nullable: true, description: 'الأب — `null` = المستوى الأول، والغايب في التعديل = مكانه زي ما هو' })
  @IsOptional() @IsString() parent?: string | null;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(CATEGORY_LIMITS.name) name: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CATEGORY_LIMITS.shortName) shortName?: string | null;

  @Field(() => String, { nullable: true, description: 'الرابط — الغايب بيتولّد من الاسم مرّة' })
  @IsOptional() @IsString() @MaxLength(CATEGORY_LIMITS.slug) slug?: string | null;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CATEGORY_LIMITS.description) description?: string | null;

  @Field(() => String, { nullable: true, description: 'مفتاح من `CATEGORY_ICONS` — `null` بيشيلها' })
  @IsOptional() @IsIn([...CATEGORY_ICONS, null]) icon?: string | null;

  @Field(() => String, { nullable: true, description: '`media://<scid>` من المكتبة — `null` بيشيلها' })
  @IsOptional() @IsString() @MaxLength(300) cover?: string | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() hidden?: boolean | null;
}

@InputType('ApiCategoryPresetStageInput')
export class ApiCategoryPresetStageInput {
  @Field(() => String) @IsIn(SCHOOL_STAGES.map((stage) => stage.key)) key: string;

  @Field(() => [Int], { nullable: true, description: 'أرقام الصفوف (١…٦) — الفاضي = كل صفوف المرحلة' })
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsInt({ each: true }) @Min(1, { each: true }) @Max(12, { each: true })
  grades?: number[] | null;
}

@InputType('ApiApplyCategoryPresetInput')
export class ApiApplyCategoryPresetInput {
  @Field(() => [ApiCategoryPresetStageInput])
  @IsArray() @ArrayMaxSize(SCHOOL_STAGES.length) @ValidateNested({ each: true }) @Type(() => ApiCategoryPresetStageInput)
  stages: ApiCategoryPresetStageInput[];
}

@InputType('ApiCourseCategoryTextInput')
export class ApiCourseCategoryTextInput {
  @Field(() => String) @IsString() @MaxLength(CATEGORY_LIMITS.label) ar: string;
  @Field(() => String) @IsString() @MaxLength(CATEGORY_LIMITS.label) en: string;
}

@InputType('ApiSaveCourseCatalogSettingsInput')
export class ApiSaveCourseCatalogSettingsInput {
  @Field(() => CourseCatalogPreset, { nullable: true, description: 'تغيير النوع بيرجّع المسمّيات لافتراضيه إلا لو اتبعتت معاه' })
  @IsOptional() @IsEnum(CourseCatalogPreset) preset?: CourseCatalogPreset | null;

  @Field(() => ApiCourseCategoryTextInput, { nullable: true, description: '`null` = الافتراضي' })
  @IsOptional() @ValidateNested() @Type(() => ApiCourseCategoryTextInput) levelOne?: ApiCourseCategoryTextInput | null;

  @Field(() => ApiCourseCategoryTextInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => ApiCourseCategoryTextInput) levelTwo?: ApiCourseCategoryTextInput | null;
}
