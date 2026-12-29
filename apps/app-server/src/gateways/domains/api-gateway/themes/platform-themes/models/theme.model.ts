import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiThemeVersionSummary')
export class ApiThemeVersionSummary {
  @Field(() => ID) _id: string;
  @Field(() => Int) version: number;
  @Field(() => String) semver: string;
  @Field(() => String) layoutKey: string;
  @Field(() => String) layoutVersion: string;
  @Field(() => JsonScalar) designTokens: unknown;
}

@ObjectType('ApiThemeTag')
export class ApiThemeTag {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('ApiTheme')
export class ApiTheme {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) key: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: 'الاسم بالإنجليزي — فاضي = العربي' }) nameEn?: string | null;
  @Field(() => String, { nullable: true }) descriptionEn?: string | null;
  @Field(() => [ApiThemeTag], { description: 'تصنيفات العرض بالترتيب' }) tags: ApiThemeTag[];
  @Field(() => String, { nullable: true, description: 'منصّة تعرض القالب شغّالًا — زرار «معاينة»' }) demoUrl?: string | null;
  @Field(() => String, { nullable: true, description: 'صورة القالب' }) previewUrl?: string | null;
  @Field(() => String, { nullable: true, description: 'صورة القالب بالإنجليزي — الغلاف الإنجليزي، وإلا نفس previewUrl' }) previewUrlEn?: string | null;
  @Field(() => Boolean) isDefault: boolean;
  @Field(() => Int, { description: 'كام مرّة اتثبّت — بيزيد بس، وحذف نسخة مابينقّصوش' }) installsCount: number;
  @Field(() => Float, { description: 'متوسط التقييم بخانة عشرية — صفر من غير تقييمات' }) ratingAverage: number;
  @Field(() => Int) ratingCount: number;
  @Field(() => ApiThemeVersionSummary, { nullable: true }) latestVersion: ApiThemeVersionSummary | null;
}

@ObjectType('ApiThemesResponse')
export class ApiThemesResponse extends BaseResponse {
  @Field(() => [ApiTheme]) data: ApiTheme[];
}

@ObjectType('ApiThemeWidget')
export class ApiThemeWidget {
  @Field(() => String) key: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) icon: string | null;
  @Field(() => JsonScalar) settingsSchema: unknown;
  @Field(() => JsonScalar) blockSchemas: unknown;
  @Field(() => Int, { nullable: true }) maxInstances: number | null;
  @Field(() => [String], { description: 'يتحطّ فين — `header` · `main` · `footer`' }) zones: string[];
}

@ObjectType('ApiPlatformTheme')
export class ApiPlatformTheme {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) theme: string;
  @Field(() => ID) themeVersion: string;
  @Field(() => String) name: string;
  @Field(() => String) layoutKey: string;
  @Field(() => String) layoutVersion: string;
  @Field(() => JsonScalar) designTokens: unknown;
  @Field(() => JsonScalar) settings: unknown;
  @Field(() => Boolean) isActive: boolean;
  @Field(() => Date, { nullable: true }) lastPublishedAt: Date | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiInstalledTheme')
export class ApiInstalledTheme {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => Boolean) isActive: boolean;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) lastPublishedAt: Date | null;

  @Field(() => String) themeKey: string;
  @Field(() => Boolean, { description: 'صاحب المنصّة سمّى النسخة بنفسه — false = تتعرض باسم القالب بلغة اللوحة' }) named: boolean;
  @Field(() => String) themeName: string;
  @Field(() => String, { nullable: true, description: 'اسم القالب بالإنجليزي — فاضي = العربي' }) themeNameEn: string | null;
  @Field(() => String, { nullable: true }) previewUrl: string | null;
  @Field(() => String, { nullable: true, description: 'الغلاف الإنجليزي، وإلا نفس previewUrl' }) previewUrlEn: string | null;

  @Field(() => Int) version: number;
  @Field(() => String) semver: string;

  @Field(() => Boolean, { description: 'فيها تعديلات لسه مااتنشرتش — صفحات مسوّدة أو إعدادات مسوّدة' }) hasDraft: boolean;

  @Field(() => String, { nullable: true }) latestSemver: string | null;
}

@ObjectType('ApiInstalledThemesResponse')
export class ApiInstalledThemesResponse extends BaseResponse {
  @Field(() => [ApiInstalledTheme]) data: ApiInstalledTheme[];
}

@ObjectType('ApiThemeUpdate')
export class ApiThemeUpdate {
  @Field(() => Boolean, { description: 'فيه نسخة أحدث من نفس القالب' }) available: boolean;
  @Field(() => Int) currentVersion: number;
  @Field(() => Int, { nullable: true }) latestVersion: number | null;
}

@ObjectType('ApiPlatformThemeResponse')
export class ApiPlatformThemeResponse extends BaseResponse {
  @Field(() => ApiPlatformTheme, { nullable: true }) platformTheme: ApiPlatformTheme | null;
  @Field(() => [ApiThemeWidget], { nullable: true, description: 'الـ widgets المتاحة في نسخة القالب' })
  widgetCatalog?: ApiThemeWidget[] | null;
  @Field(() => ApiThemeUpdate, { nullable: true, description: 'هل فيه ترقية متاحة' })
  update?: ApiThemeUpdate | null;
}

@ObjectType('ApiDroppedSection')
export class ApiDroppedSection {
  @Field(() => String) page: string;
  @Field(() => String) widget: string;
  @Field(() => String) reason: string;
}

@ObjectType('ApiUpgradeThemeResponse')
export class ApiUpgradeThemeResponse extends BaseResponse {
  @Field(() => ApiPlatformTheme) platformTheme: ApiPlatformTheme;
  @Field(() => Int) fromVersion: number;
  @Field(() => Int) toVersion: number;
  @Field(() => Int, { description: 'أقسام اتنقلت زي ما هي' }) keptSections: number;
  @Field(() => [ApiDroppedSection], { description: 'أقسام اتشالت لأن الـ widget مابقاش موجود' })
  dropped: ApiDroppedSection[];
}
