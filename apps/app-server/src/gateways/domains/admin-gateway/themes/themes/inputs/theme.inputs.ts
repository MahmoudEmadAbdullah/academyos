import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { SUPPORTED_LOCALES, type SupportedLocale } from 'src/shared/constants';
import {
  ArrayMaxSize,
  IsUrl,
  ValidateIf,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  Max,
  Min,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { LAYOUT_KEY_PATTERN, LAYOUT_VERSION_PATTERN } from 'src/shared/constants';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import {
  THEME_COVER_MAX_BYTES,
  THEME_COVER_MIMES,
  THEME_TAGS_MAX,
  THEME_TAG_MAX_LENGTH,
} from '@academyos/constants';

@InputType('AdminCreateThemeInput')
export class AdminCreateThemeInput {
  @Field(() => String, { description: 'معرّف ثابت: modern-academy' })
  @IsString()
  @Matches(/^[a-z][a-z0-9-]*$/, { message: 'المعرّف: حروف صغيرة وأرقام وشرطات' })
  @MinLength(3)
  @MaxLength(60)
  key: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @Field(() => ID, { nullable: true, description: 'صورة المعاينة من مكتبة الوسائط' })
  @IsOptional()
  @IsMongoId()
  preview?: string;
}

@InputType('AdminThemeTagInput')
export class AdminThemeTagInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(THEME_TAG_MAX_LENGTH) ar: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(THEME_TAG_MAX_LENGTH) en: string;
}

@InputType('AdminUpdateThemeInput')
export class AdminUpdateThemeInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  theme: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsMongoId()
  preview?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nameEn?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionEn?: string;

  @Field(() => [AdminThemeTagInput], { nullable: true, description: 'بتستبدل القايمة كلها' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(THEME_TAGS_MAX)
  @ValidateNested({ each: true })
  @Type(() => AdminThemeTagInput)
  tags?: AdminThemeTagInput[];

  @Field(() => String, { nullable: true, description: 'فاضي = من غير زرار معاينة' })
  @IsOptional()
  @ValidateIf((_, value) => value !== '')
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_tld: false })
  @MaxLength(300)
  demoUrl?: string;
}

@InputType('AdminThemeWidgetInput')
export class AdminThemeWidgetInput {
  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  key: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  name: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  icon?: string;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  maxInstances?: number;

  @Field(() => JsonScalar, { nullable: true })
  @IsOptional()
  @IsObject()
  settingsSchema?: Record<string, unknown>;

  @Field(() => JsonScalar, { nullable: true })
  @IsOptional()
  @IsObject()
  blockSchemas?: Record<string, unknown>;
}

@InputType('AdminThemePageInput')
export class AdminThemePageInput {
  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  key: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  title: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  slug: string;

  @Field(() => JsonScalar, { nullable: true, description: 'أقسام الصفحة الافتراضية' })
  @IsOptional()
  @IsArray()
  sections?: Record<string, unknown>[];
}

@InputType('AdminCreateThemeVersionInput')
export class AdminCreateThemeVersionInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  theme: string;

  @Field(() => ID, { nullable: true, description: 'نسخة نبدأ منها — الأسهل لعمل v2 من v1' })
  @IsOptional()
  @IsString()
  cloneFrom?: string;

  @Field(() => String, { nullable: true, description: 'درجة الترقيم: major · minor · patch (الافتراضي patch)' })
  @IsOptional()
  @IsIn(['major', 'minor', 'patch'])
  bump?: 'major' | 'minor' | 'patch';

  @Field(() => String, { nullable: true, description: 'الهيكل في الـ storefront: academy' })
  @IsOptional()
  @Matches(LAYOUT_KEY_PATTERN, { message: 'معرّف الهيكل: حروف صغيرة وشرطات' })
  layoutKey?: string;

  @Field(() => String, { nullable: true, description: 'نسخة الهيكل: v1' })
  @IsOptional()
  @Matches(LAYOUT_VERSION_PATTERN, { message: 'نسخة الهيكل بالشكل v1' })
  layoutVersion?: string;

  @Field(() => JsonScalar, { nullable: true })
  @IsOptional()
  @IsObject()
  designTokens?: Record<string, unknown>;

  @Field(() => JsonScalar, { nullable: true })
  @IsOptional()
  @IsObject()
  settingsSchema?: Record<string, unknown>;

  @Field(() => JsonScalar, { nullable: true })
  @IsOptional()
  @IsObject()
  defaultSettings?: Record<string, unknown>;

  @Field(() => [AdminThemeWidgetInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminThemeWidgetInput)
  widgetCatalog?: AdminThemeWidgetInput[];

  @Field(() => [AdminThemePageInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminThemePageInput)
  pages?: AdminThemePageInput[];
}

@InputType('AdminThemeCoverUploadInput')
export class AdminThemeCoverUploadInput {
  @Field(() => ID) @IsMongoId()
  theme: string;

  @Field(() => String, { description: 'jpeg أو png أو webp' })
  @IsIn([...THEME_COVER_MIMES])
  mimetype: string;

  @Field(() => Int) @IsInt() @Min(1) @Max(THEME_COVER_MAX_BYTES)
  sizeInBytes: number;
}

@InputType('AdminSetThemeCoverInput')
export class AdminSetThemeCoverInput {
  @Field(() => ID) @IsMongoId()
  theme: string;

  @Field(() => String, { nullable: true, description: 'أنهي غلاف: ar (الافتراضي) أو en — الإنجليزي لصفحة الهبوط بالإنجليزي' })
  @IsOptional() @IsIn([...SUPPORTED_LOCALES])
  locale?: SupportedLocale;

  @Field(() => String, { nullable: true, description: 'مفتاح الملف المرفوع — null بيشيل الغلاف ويرجّع الصورة الثابتة' })
  @IsOptional() @IsString() @MaxLength(300)
  key?: string | null;

  @Field(() => String, { nullable: true, description: 'نفس النوع المُعلن عند طلب الرفع — مطلوب مع key' })
  @IsOptional() @IsIn([...THEME_COVER_MIMES])
  mimetype?: string;

  @Field(() => Int, { nullable: true, description: 'نفس الحجم المُعلن عند طلب الرفع — مطلوب مع key' })
  @IsOptional() @IsInt() @Min(1) @Max(THEME_COVER_MAX_BYTES)
  sizeInBytes?: number;
}

@InputType('AdminSetThemeHiddenInput')
export class AdminSetThemeHiddenInput {
  @Field(() => ID) @IsMongoId()
  theme: string;

  @Field(() => Boolean) @IsBoolean()
  hidden: boolean;
}
