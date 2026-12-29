import { Field, Int, ObjectType } from '@nestjs/graphql';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiThemePage } from '../../platform-themes/models/theme-page.model';
import { ApiPlatformTheme, ApiThemeWidget } from '../../platform-themes/models/theme.model';

@ObjectType('ApiEditorState')
export class ApiEditorState {
  @Field(() => ApiPlatformTheme) platformTheme: ApiPlatformTheme;
  @Field(() => [ApiThemeWidget], { description: 'الـ widgets المتاحة' }) widgetCatalog: ApiThemeWidget[];
  @Field(() => JsonScalar, { description: 'وصف الإعدادات العامة' }) settingsSchema: unknown;
  @Field(() => JsonScalar, { description: 'القيم الحالية في المحرّر (المسوّدة لو موجودة)' }) designTokens: unknown;
  @Field(() => JsonScalar) settings: unknown;
  @Field(() => [ApiThemePage], { description: 'المسوّدة بتحجب المنشورة' }) pages: ApiThemePage[];
  @Field(() => Boolean) hasUnpublishedChanges: boolean;
  @Field(() => [String], { description: 'ترتيب المجموعات في الشجرة — `main` = الصفحة المفتوحة' })
  groupsOrder: string[];
}

@ObjectType('ApiEditorStateResponse')
export class ApiEditorStateResponse extends BaseResponse {
  @Field(() => ApiEditorState) editor: ApiEditorState;
}

@ObjectType('ApiThemePageResponse')
export class ApiThemePageResponse extends BaseResponse {
  @Field(() => ApiThemePage) page: ApiThemePage;
}

@ObjectType('ApiThemeSettingsResponse')
export class ApiThemeSettingsResponse extends BaseResponse {
  @Field(() => ApiPlatformTheme) platformTheme: ApiPlatformTheme;
}

@ObjectType('ApiPublishThemeResponse')
export class ApiPublishThemeResponse extends BaseResponse {
  @Field(() => Int) publishedPages: number;
  @Field(() => Boolean) publishedSettings: boolean;
}

@ObjectType('ApiDiscardThemeResponse')
export class ApiDiscardThemeResponse extends BaseResponse {
  @Field(() => Int) discardedPages: number;
}

@ObjectType('ApiPreviewLinkResponse')
export class ApiPreviewLinkResponse extends BaseResponse {
  @Field(() => String, { description: 'الرابط الكامل — يتحط في iframe المحرّر' }) url: string;
  @Field(() => String) token: string;
  @Field(() => Int, { description: 'ثواني' }) expiresInSec: number;
}
