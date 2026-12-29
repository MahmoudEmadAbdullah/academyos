import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { DevicePlatform } from '@academyos/enums';

@InputType('ApiClientContextInput')
export class ApiClientContextInput {
  @Field(() => String, { description: 'معرّف ثابت للجهاز — بيولّده الفرونت مرة ويحتفظ بيه' })
  @MaxLength(128) @IsNotEmpty() @IsString()
  deviceId: string;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString() @MaxLength(128)
  deviceName?: string;

  @Field(() => DevicePlatform, { nullable: true })
  @IsOptional() @IsEnum(DevicePlatform)
  platform?: DevicePlatform;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString() @MaxLength(32)
  appVersion?: string;

  @Field(() => Boolean, {
    nullable: true,
    description:
      'للويب: true → توكن التجديد في httpOnly cookie + csrfToken في الرد. ' +
      'false → في الرد. لو ماتبعتتش → default العميل (user-app: body، platform-web: cookie)',
  })
  @IsOptional() @IsBoolean()
  useCookies?: boolean;
}
