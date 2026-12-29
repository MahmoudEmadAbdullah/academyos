import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CourseCatalogPreset } from '@academyos/enums';

registerEnumType(CourseCatalogPreset, { name: 'ApiCourseCatalogPreset' });

@ObjectType('ApiCourseCategoryText')
export class ApiCourseCategoryText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('ApiCourseCatalogSettings')
export class ApiCourseCatalogSettings {
  @Field(() => CourseCatalogPreset) preset: CourseCatalogPreset;
  @Field(() => Boolean, { description: 'المدرّس اختار نوع المنصّة قبل كده — `false` = اعرض شاشة الاختيار' }) chosen: boolean;
  @Field(() => ApiCourseCategoryText, { description: 'مسمّى المستوى الأول («المرحلة») — محلول بالافتراضي' }) levelOne: ApiCourseCategoryText;
  @Field(() => ApiCourseCategoryText, { description: 'مسمّى المستوى التاني («الصف»)' }) levelTwo: ApiCourseCategoryText;
}

@ObjectType('ApiCourseCategory')
export class ApiCourseCategory {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID, { nullable: true, description: '`null` = المستوى الأول' }) parent: string | null;
  @Field(() => String) slug: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) shortName: string | null;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: 'مفتاح من `CATEGORY_ICONS`' }) icon: string | null;
  @Field(() => String, { nullable: true, description: '`media://` زي ما اتخزّن' }) cover: string | null;
  @Field(() => String, { nullable: true, description: 'رابط الصورة الفعلي للعرض في اللوحة' }) coverUrl: string | null;
  @Field(() => Int) position: number;
  @Field(() => Boolean) hidden: boolean;
  @Field(() => Int, { description: 'كل كورساته غير المحذوفة — الأب بيعدّ كورسات أبنائه من غير تكرار' }) courses: number;
  @Field(() => Int, { description: 'المنشورة بس' }) publishedCourses: number;
}

@ObjectType('ApiCourseCategoriesResponse')
export class ApiCourseCategoriesResponse extends BaseResponse {
  @Field(() => [ApiCourseCategory], { description: 'مفرودة بالترتيب: كل أب وبعده أبناؤه' }) categories: ApiCourseCategory[];
  @Field(() => ApiCourseCatalogSettings) settings: ApiCourseCatalogSettings;
  @Field(() => Int, { description: 'كورسات من غير أي تصنيف' }) uncategorized: number;
  @Field(() => Int, { description: 'كل كورسات المنصّة' }) totalCourses: number;
}

@ObjectType('ApiCourseCategoryResponse')
export class ApiCourseCategoryResponse extends BaseResponse {
  @Field(() => ApiCourseCategory) category: ApiCourseCategory;
}

@ObjectType('ApiCourseCatalogSettingsResponse')
export class ApiCourseCatalogSettingsResponse extends BaseResponse {
  @Field(() => ApiCourseCatalogSettings) settings: ApiCourseCatalogSettings;
}

@ObjectType('ApiCourseCategoriesOfCourseResponse')
export class ApiCourseCategoriesOfCourseResponse extends BaseResponse {
  @Field(() => ID) course: string;
  @Field(() => [ID], { description: 'بالترتيب — الأول رئيسي' }) categories: string[];
}

@ObjectType('ApiApplyCategoryPresetResponse')
export class ApiApplyCategoryPresetResponse extends BaseResponse {
  @Field(() => Int, { description: 'التصنيفات اللي اتضافت فعلًا — الموجود مابيتكرّرش' }) created: number;
}

@ObjectType('ApiCategoryPresetGrade')
export class ApiCategoryPresetGrade {
  @Field(() => Int, { description: 'رقم الصف في المرحلة (١…٦) — اللي بيتبعت في الاختيار' }) number: number;
  @Field(() => String) slug: string;
  @Field(() => ApiCourseCategoryText) name: ApiCourseCategoryText;
  @Field(() => ApiCourseCategoryText) short: ApiCourseCategoryText;
}

@ObjectType('ApiCategoryPresetStage')
export class ApiCategoryPresetStage {
  @Field(() => String) key: string;
  @Field(() => String) slug: string;
  @Field(() => ApiCourseCategoryText) name: ApiCourseCategoryText;
  @Field(() => String) icon: string;
  @Field(() => [ApiCategoryPresetGrade]) grades: ApiCategoryPresetGrade[];
}

@ObjectType('ApiCategoryPresetsResponse')
export class ApiCategoryPresetsResponse extends BaseResponse {
  @Field(() => [ApiCategoryPresetStage], { description: 'مراحل التعليم المصري وصفوفها' }) stages: ApiCategoryPresetStage[];
}

@ObjectType('ApiStoreCategory')
export class ApiStoreCategory {
  @Field(() => String) slug: string;
  @Field(() => String, { description: '`/courses?category=<slug>`' }) href: string;
  @Field(() => String, { nullable: true, description: 'رابط الأب — `null` = المستوى الأول' }) parent: string | null;
  @Field(() => String) name: string;
  @Field(() => String, { description: 'المختصر — أو الاسم الكامل لو مالوش' }) shortName: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true }) icon: string | null;
  @Field(() => String, { nullable: true, description: 'رابط فعلي' }) cover: string | null;
  @Field(() => Int, { description: 'الكورسات المنشورة — الأب بأبنائه' }) courses: number;
}

@ObjectType('ApiStoreCategoriesResponse')
export class ApiStoreCategoriesResponse extends BaseResponse {
  @Field(() => [ApiStoreCategory], { description: 'مفرودة بالترتيب: كل أب وبعده أبناؤه' }) categories: ApiStoreCategory[];
  @Field(() => CourseCatalogPreset) preset: CourseCatalogPreset;
  @Field(() => ApiCourseCategoryText) levelOne: ApiCourseCategoryText;
  @Field(() => ApiCourseCategoryText) levelTwo: ApiCourseCategoryText;
}

@ObjectType('ApiStoreCategoryResponse')
export class ApiStoreCategoryResponse extends BaseResponse {
  @Field(() => ApiStoreCategory, { nullable: true, description: '`null` = مش موجود أو مخفي' }) category: ApiStoreCategory | null;
  @Field(() => String, { nullable: true, description: 'الرابط الحالي لو الطلب برابط قديم — الستورفرونت بيحوّل ٣٠١' })
  redirect: string | null;
  @Field(() => ApiStoreCategory, { nullable: true, description: 'الأب لو ده تصنيف فرعي' }) parentCategory: ApiStoreCategory | null;
  @Field(() => [ApiStoreCategory], { description: 'الأبناء لو ده أب، والإخوة لو ابن' }) related: ApiStoreCategory[];
}
