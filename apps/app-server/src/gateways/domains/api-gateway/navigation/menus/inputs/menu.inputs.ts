import { Field, ID, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { MenuItemType } from '@academyos/enums';

@InputType('ApiMenuChildInput')
export class ApiMenuChildInput {
  @Field(() => String, { nullable: true, description: 'فاضي = بند جديد' }) @IsOptional() @IsString() id?: string | null;
  @Field(() => String) @IsString() @MaxLength(60) title: string;
  @Field(() => MenuItemType) @IsEnum(MenuItemType) type: MenuItemType;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) value?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() newTab?: boolean;
}

@InputType('ApiMenuItemInput')
export class ApiMenuItemInput extends ApiMenuChildInput {
  @Field(() => [ApiMenuChildInput], { nullable: true })
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => ApiMenuChildInput)
  children?: ApiMenuChildInput[];
}

@InputType('ApiSaveMenuInput')
export class ApiSaveMenuInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = قائمة جديدة' }) @IsOptional() @IsString() menu?: string | null;
  @Field(() => String) @IsString() @MaxLength(60) title: string;
  @Field(() => String) @IsString() @MaxLength(40) handle: string;
  @Field(() => [ApiMenuItemInput])
  @IsArray() @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => ApiMenuItemInput)
  items: ApiMenuItemInput[];
}
