import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { ThemeStatus } from '@academyos/enums';

@ObjectType('AdminThemePreview')
export class AdminThemePreview {
  @Field(() => ID) _id: string;
  @Field(() => String, { nullable: true }) fileUrl?: string | null;
}

@ObjectType('AdminThemeVersionSummary')
export class AdminThemeVersionSummary {
  @Field(() => ID) _id: string;
  @Field(() => Int) version: number;
  @Field(() => String, { nullable: true, description: 'الرقم المعروض: 1.2.0' }) semver?: string | null;
  @Field(() => String) layoutKey: string;
  @Field(() => String) layoutVersion: string;
  @Field(() => ThemeStatus) status: ThemeStatus;
  @Field(() => Date, { nullable: true }) publishedAt?: Date | null;
}

@ObjectType('AdminThemeTag')
export class AdminThemeTag {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('AdminTheme')
export class AdminTheme {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) key: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => String, { nullable: true }) nameEn?: string | null;
  @Field(() => String, { nullable: true }) descriptionEn?: string | null;
  @Field(() => [AdminThemeTag]) tags: AdminThemeTag[];
  @Field(() => String, { nullable: true, description: 'منصّة تعرض القالب شغّالًا — زرار «معاينة» في صفحة الهبوط' }) demoUrl?: string | null;
  @Field(() => AdminThemePreview, { nullable: true }) preview?: AdminThemePreview | null;
  @Field(() => String, { nullable: true, description: 'صورة معاينة ثابتة مرفقة مع القالب — `preview` بيغلبها' }) previewImage?: string | null;
  @Field(() => String, { nullable: true, description: 'رابط الصورة المعروضة في المعرض: الغلاف المرفوع، وإلا صورة القالب الثابتة' }) coverUrl?: string | null;
  @Field(() => Boolean, { description: 'فيه غلاف مرفوع من الإدارة (يتشال ويرجع للصورة الثابتة)' }) hasCover: boolean;
  @Field(() => String, { nullable: true, description: 'الصورة المعروضة بالإنجليزي: الغلاف الإنجليزي، وإلا نفس coverUrl' }) coverUrlEn?: string | null;
  @Field(() => Boolean, { description: 'فيه غلاف إنجليزي مرفوع (يتشال ويرجع للعربي)' }) hasCoverEn: boolean;
  @Field(() => Boolean, { description: 'مخفي مؤقّتًا من معرض المنصّات' }) hidden: boolean;
  @Field(() => Int, { nullable: true, description: 'كام منصّة القالب ده منشور عليها دلوقتي' }) platformsUsing?: number;
  @Field(() => Int, { description: 'كام مرّة اتثبّت — بيزيد بس' }) installsCount: number;
  @Field(() => Float, { description: 'متوسط التقييم بخانة عشرية' }) ratingAverage: number;
  @Field(() => Int) ratingCount: number;
  @Field(() => ThemeStatus) status: ThemeStatus;
  @Field(() => Boolean) isDefault: boolean;
  @Field(() => AdminThemeVersionSummary, { nullable: true })
  latestVersion?: AdminThemeVersionSummary | null;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('AdminThemeWidget')
export class AdminThemeWidget {
  @Field(() => String) key: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) icon?: string | null;
  @Field(() => Int, { nullable: true }) maxInstances?: number | null;
  @Field(() => [String], { nullable: true, description: 'header · main · footer' }) zones?: string[] | null;
  @Field(() => JsonScalar) settingsSchema: Record<string, unknown>;
  @Field(() => JsonScalar) blockSchemas: Record<string, unknown>;
}

@ObjectType('AdminThemePageDefinition')
export class AdminThemePageDefinition {
  @Field(() => String) key: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => String, { nullable: true, description: 'page · group' }) kind?: string | null;
  @Field(() => JsonScalar) sections: Record<string, unknown>[];
}

@ObjectType('AdminThemeVersion')
export class AdminThemeVersion {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) theme: string;
  @Field(() => Int) version: number;
  @Field(() => String, { nullable: true, description: 'الرقم المعروض: 1.2.0' }) semver?: string | null;
  @Field(() => String) layoutKey: string;
  @Field(() => String) layoutVersion: string;
  @Field(() => JsonScalar) designTokens: Record<string, unknown>;
  @Field(() => JsonScalar) settingsSchema: Record<string, unknown>;
  @Field(() => JsonScalar) defaultSettings: Record<string, unknown>;
  @Field(() => [AdminThemeWidget]) widgetCatalog: AdminThemeWidget[];
  @Field(() => [AdminThemePageDefinition]) pages: AdminThemePageDefinition[];
  @Field(() => ThemeStatus) status: ThemeStatus;
  @Field(() => Date, { nullable: true }) publishedAt?: Date | null;
  @Field(() => Int, { nullable: true }) platformsUsing?: number;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('AdminThemesResponse')
export class AdminThemesResponse extends BaseResponse {
  @Field(() => [AdminTheme]) themes: AdminTheme[];
}

@ObjectType('AdminThemeResponse')
export class AdminThemeResponse extends BaseResponse {
  @Field(() => AdminTheme) theme: AdminTheme;
}

@ObjectType('AdminThemeVersionsResponse')
export class AdminThemeVersionsResponse extends BaseResponse {
  @Field(() => [AdminThemeVersion]) versions: AdminThemeVersion[];
}

@ObjectType('AdminThemeVersionResponse')
export class AdminThemeVersionResponse extends BaseResponse {
  @Field(() => AdminThemeVersion) version: AdminThemeVersion;
}

@ObjectType('AdminThemeCoverUploadResponse')
export class AdminThemeCoverUploadResponse extends BaseResponse {
  @Field(() => String, { description: 'PUT الملف هنا بنفس النوع والحجم المُعلنين' }) uploadUrl: string;
  @Field(() => String, { description: 'مفتاح الملف — بيتبعت في setThemeCover' }) key: string;
  @Field(() => Int) expiresInSec: number;
}

@ObjectType('AdminThemePreviewLinkResponse')
export class AdminThemePreviewLinkResponse extends BaseResponse {
  @Field(() => String, { description: 'رابط معاينة موقّع في الستورفرونت' }) url: string;
  @Field(() => String, { description: 'النطاق الفرعي لمنصّة المعاينة' }) platform: string;
  @Field(() => Int) expiresInSec: number;
}
