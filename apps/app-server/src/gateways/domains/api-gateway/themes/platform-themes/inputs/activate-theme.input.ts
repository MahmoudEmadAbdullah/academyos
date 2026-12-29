import { Field, ID, InputType } from '@nestjs/graphql';
import { IsOptional, IsString, MaxLength } from 'class-validator';

@InputType('ApiActivateThemeInput')
export class ApiActivateThemeInput {
  @Field(() => ID) @IsString() theme: string;
  @Field(() => ID, { nullable: true, description: 'نسخة معيّنة — الافتراضي آخر نسخة منشورة' })
  @IsOptional() @IsString()
  themeVersion?: string;

  @Field(() => String, {
    nullable: true,
    description: 'اسم النسخة — بيتولّد من اسم القالب لو ماتبعتش',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;
}
