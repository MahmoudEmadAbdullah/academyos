import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { DevicePlatform } from '@academyos/enums';

@InputType('AdminClientContextInput')
export class AdminClientContextInput {
  @Field(() => String, { description: 'معرّف ثابت للمتصفح/الجهاز' })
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

  @Field(() => Boolean, { nullable: true, description: 'default للأدمن: true (cookie)' })
  @IsOptional() @IsBoolean()
  useCookies?: boolean;
}
