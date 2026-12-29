import { Field, ID, ObjectType, Int } from '@nestjs/graphql';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiRenderedLegalLink')
export class ApiRenderedLegalLink {
  @Field(() => String, { description: 'privacy · terms' }) key: string;
  @Field(() => String, { description: 'اسم الصفحة بلغة العرض' }) title: string;
  @Field(() => String, { description: 'المسار في الستورفرونت' }) href: string;
}

@ObjectType('ApiRenderedPlatform')
export class ApiRenderedPlatform {
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => String, { nullable: true }) logoUrl: string | null;
  @Field(() => String, { description: 'لغة الصفحة دي' }) locale: string;
  @Field(() => String, { description: 'لغة محتوى المدرّس الأصلية — مساراتها من غير بادئة' }) defaultLocale: string;
  @Field(() => [String], { description: 'اللغات المنشورة، الأصلية أولًا' }) locales: string[];
  @Field(() => String, { description: 'rtl أو ltr' }) direction: string;
  @Field(() => Boolean, { description: 'تظهر شارة أكاديمي أو إس — بتتشال بميزة remove_branding' }) branded: boolean;
  @Field(() => Int, { description: 'الكورسات المنشورة مقصوصة عند ٨ — القالب بيحدّد بيها شكل الكتالوج' }) catalogSize: number;
  @Field(() => [ApiRenderedLegalLink], { description: 'الصفحات القانونية المنشورة — روابط الفوتر' }) legalPages: ApiRenderedLegalLink[];
  @Field(() => Boolean, { description: 'خدمة أولياء الأمور شغّالة — اختيار «وليّ أمر» في الدخول' }) guardians: boolean;
}

@ObjectType('ApiRenderedTheme')
export class ApiRenderedTheme {
  @Field(() => String, { description: 'الهيكل في الـ storefront' }) layoutKey: string;
  @Field(() => String) layoutVersion: string;
  @Field(() => JsonScalar, { description: 'بتتحوّل CSS variables' }) designTokens: unknown;
}

@ObjectType('ApiRenderedBlock')
export class ApiRenderedBlock {
  @Field(() => ID) id: string;
  @Field(() => String) type: string;
  @Field(() => JsonScalar) settings: unknown;
  @Field(() => JsonScalar, { nullable: true, description: 'بيانات حيّة للحقول (كورسات، قوائم) — جنب الإعدادات مش فوقها' })
  resolved?: unknown;
}

@ObjectType('ApiRenderedSection')
export class ApiRenderedSection {
  @Field(() => ID, { description: 'ثابت عبر التعديلات' }) id: string;
  @Field(() => String, { description: 'مفتاح الـ widget في الهيكل' }) widget: string;
  @Field(() => Boolean) visible: boolean;
  @Field(() => JsonScalar) settings: unknown;
  @Field(() => [ApiRenderedBlock]) blocks: ApiRenderedBlock[];
  @Field(() => JsonScalar, { nullable: true, description: 'بيانات حيّة للحقول (كورسات، قوائم) — جنب الإعدادات مش فوقها' })
  resolved?: unknown;
}

@ObjectType('ApiRenderedGroup')
export class ApiRenderedGroup {
  @Field(() => String, { description: '`header-group` · `footer-group`' }) key: string;
  @Field(() => String) title: string;
  @Field(() => [ApiRenderedSection]) sections: ApiRenderedSection[];
}

@ObjectType('ApiPageSeo')
export class ApiPageSeo {
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true }) image: string | null;
}

@ObjectType('ApiRenderedPageBody')
export class ApiRenderedPageBody {
  @Field(() => String) key: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => [ApiRenderedSection]) sections: ApiRenderedSection[];
  @Field(() => ApiPageSeo) seo: ApiPageSeo;
}

@ObjectType('ApiRenderPageResponse')
export class ApiRenderPageResponse extends BaseResponse {
  @Field(() => ApiRenderedPlatform) platform: ApiRenderedPlatform;
  @Field(() => ApiRenderedTheme) theme: ApiRenderedTheme;
  @Field(() => ApiRenderedPageBody) page: ApiRenderedPageBody;
  @Field(() => [ApiRenderedGroup], { description: 'الهيدر والفوتر — فاضية = الستورفرونت بيستعمل الثابتين بتوعه' })
  groups: ApiRenderedGroup[];
  @Field(() => [String], { description: 'ترتيب المجموعات — `main` = الصفحة نفسها' })
  groupsOrder: string[];
}
