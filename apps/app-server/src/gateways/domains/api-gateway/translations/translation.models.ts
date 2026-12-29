import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsString, MaxLength, ValidateNested } from 'class-validator';
import { SUPPORTED_LOCALES, TRANSLATION_VALUE_MAX } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { TranslationFieldState, TranslationKind } from '@academyos/enums';

registerEnumType(TranslationKind, { name: 'ApiTranslationKind' });
registerEnumType(TranslationFieldState, { name: 'ApiTranslationFieldState' });

@ObjectType('ApiTranslationCounts', { isAbstract: true })
export abstract class ApiTranslationCounts {
  @Field(() => Int) total: number;
  @Field(() => Int, { description: 'مراجَع أو مترجم من القالب' }) done: number;
  @Field(() => Int, { description: 'مسوّدة آلية لم تُراجَع' }) draft: number;
  @Field(() => Int, { description: 'الأصل اتعدّل بعد الترجمة' }) outdated: number;
  @Field(() => Int) missing: number;
}

@ObjectType('ApiTranslationTotals')
export class ApiTranslationTotals extends ApiTranslationCounts {}

@ObjectType('ApiTranslationOverviewItem')
export class ApiTranslationOverviewItem extends ApiTranslationCounts {
  @Field(() => TranslationKind) kind: TranslationKind;
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
}

@ObjectType('ApiTranslationOverviewResponse')
export class ApiTranslationOverviewResponse extends BaseResponse {
  @Field(() => String, { description: 'لغة المحتوى الأصلية' }) from: string;
  @Field(() => String) to: string;
  @Field(() => ApiTranslationTotals) totals: ApiTranslationTotals;
  @Field(() => [ApiTranslationOverviewItem]) items: ApiTranslationOverviewItem[];
}

@ObjectType('ApiTranslationField')
export class ApiTranslationField {
  @Field(() => String) path: string;
  @Field(() => String, { description: 'اسم الحقل — مفتاح ترجمة للحقول الثابتة (title · description…) أو اسمه من القالب' })
  label: string;
  @Field(() => String, { description: 'النصّ الأصلي' }) value: string;
  @Field(() => Boolean) multiline: boolean;
  @Field(() => String, { nullable: true }) translation: string | null;
  @Field(() => TranslationFieldState) state: TranslationFieldState;
}

@ObjectType('ApiTranslationEntry')
export class ApiTranslationEntry {
  @Field(() => String) key: string;
  @Field(() => String) type: string;
  @Field(() => String, { description: 'اسم المكوّن من القالب، أو نوع ثابت (course · lesson · section · page · offer · menu)' })
  label: string;
  @Field(() => [ApiTranslationField]) fields: ApiTranslationField[];
}

@ObjectType('ApiTranslationItem')
export class ApiTranslationItem extends ApiTranslationCounts {
  @Field(() => TranslationKind) kind: TranslationKind;
  @Field(() => ID) id: string;
  @Field(() => String) title: string;
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => [ApiTranslationEntry]) entries: ApiTranslationEntry[];
}

@ObjectType('ApiTranslationItemResponse')
export class ApiTranslationItemResponse extends BaseResponse {
  @Field(() => ApiTranslationItem) item: ApiTranslationItem;
}

@InputType('ApiSaveTranslationValueInput')
export class ApiSaveTranslationValueInput {
  @Field(() => String) @IsString() @MaxLength(200) key: string;
  @Field(() => String) @IsString() @MaxLength(300) path: string;
  @Field(() => String, { description: 'فاضي = امسح الترجمة' }) @IsString() @MaxLength(TRANSLATION_VALUE_MAX) value: string;
}

@InputType('ApiSaveTranslationsInput')
export class ApiSaveTranslationsInput {
  @Field(() => String) @IsIn(SUPPORTED_LOCALES) locale: string;
  @Field(() => TranslationKind) @IsIn(Object.values(TranslationKind)) kind: TranslationKind;
  @Field(() => ID) @IsString() @MaxLength(100) id: string;
  @Field(() => [ApiSaveTranslationValueInput])
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ApiSaveTranslationValueInput)
  values: ApiSaveTranslationValueInput[];
}
