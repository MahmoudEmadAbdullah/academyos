import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';

@InputType('ApiSectionBlockInput')
export class ApiSectionBlockInput {
  @Field(() => String) @IsString() @IsNotEmpty() type: string;
  @Field(() => JsonScalar, { nullable: true }) @IsOptional() settings?: Record<string, unknown>;
}

@InputType('ApiAddSectionInput')
export class ApiAddSectionInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => String) @IsString() @IsNotEmpty() widget: string;
  @Field(() => JsonScalar, { nullable: true }) @IsOptional() settings?: Record<string, unknown>;
  @Field(() => [ApiSectionBlockInput], { nullable: true })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ApiSectionBlockInput)
  blocks?: ApiSectionBlockInput[];
  @Field(() => Int, { nullable: true, description: 'مكان الإدراج — الافتراضي آخر الصفحة' })
  @IsOptional() @IsInt() @Min(0)
  position?: number;
}

@InputType('ApiUpdateSectionInput')
export class ApiUpdateSectionInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => JsonScalar, { description: 'بتستبدل الإعدادات كلها' })
  @IsObject()
  settings: Record<string, unknown>;
}

@InputType('ApiToggleSectionInput')
export class ApiToggleSectionInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => Boolean) @IsBoolean() visible: boolean;
}

@InputType('ApiReorderSectionsInput')
export class ApiReorderSectionsInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => [ID], { description: 'كل أقسام الصفحة بالترتيب الجديد' })
  @IsArray() @IsString({ each: true })
  sections: string[];
}

@InputType('ApiRemoveSectionInput')
export class ApiRemoveSectionInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
}

@InputType('ApiAddBlockInput')
export class ApiAddBlockInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => String) @IsString() @IsNotEmpty() type: string;
  @Field(() => JsonScalar, { nullable: true }) @IsOptional() settings?: Record<string, unknown>;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) position?: number;
}

@InputType('ApiUpdateBlockInput')
export class ApiUpdateBlockInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => ID) @IsString() block: string;
  @Field(() => JsonScalar) @IsObject() settings: Record<string, unknown>;
}

@InputType('ApiRemoveBlockInput')
export class ApiRemoveBlockInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => ID) @IsString() block: string;
}

@InputType('ApiReorderBlocksInput')
export class ApiReorderBlocksInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => ID) @IsString() section: string;
  @Field(() => [ID]) @IsArray() @IsString({ each: true }) blocks: string[];
}

@InputType('ApiPageSeoInput')
export class ApiPageSeoInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() title?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() description?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() image?: string;
}

@InputType('ApiUpdatePageMetaInput')
export class ApiUpdatePageMetaInput {
  @Field(() => String) @IsString() @IsNotEmpty() page: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() title?: string;
  @Field(() => ApiPageSeoInput, { nullable: true })
  @IsOptional() @ValidateNested() @Type(() => ApiPageSeoInput)
  seo?: ApiPageSeoInput;
}

@InputType('ApiUpdateThemeSettingsInput')
export class ApiUpdateThemeSettingsInput {
  @Field(() => JsonScalar, { nullable: true, description: 'دمج جزئي — { colors: { primary } }' })
  @IsOptional()
  designTokens?: Record<string, unknown>;

  @Field(() => JsonScalar, { nullable: true }) @IsOptional() settings?: Record<string, unknown>;
}
