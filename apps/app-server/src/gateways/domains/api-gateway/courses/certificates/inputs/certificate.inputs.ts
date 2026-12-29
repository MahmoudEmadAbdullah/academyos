import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CERTIFICATE_NAME_MAX } from 'src/shared/constants';

@InputType('ApiIssueCertificateInput')
export class ApiIssueCertificateInput {
  @Field(() => String, { description: 'دومين المنصّة' }) @IsString() host: string;

  @Field(() => String, { description: 'slug الكورس' }) @IsString() course: string;

  @Field(() => String, { description: 'الاسم زي ما الطالب عايزه يظهر في النسخة العربية' })
  @IsString() @IsNotEmpty() @MaxLength(CERTIFICATE_NAME_MAX) nameAr: string;

  @Field(() => String, { description: 'الاسم في النسخة الإنجليزية' })
  @IsString() @IsNotEmpty() @MaxLength(CERTIFICATE_NAME_MAX) nameEn: string;
}
