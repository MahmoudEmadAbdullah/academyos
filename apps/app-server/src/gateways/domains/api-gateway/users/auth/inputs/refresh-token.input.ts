import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

@InputType('ApiRefreshTokenInput')
export class ApiRefreshTokenInput {
  @Field(() => String, {
    nullable: true,
    description: 'الموبايل بيبعته هنا — الويب بيتقرا من الكوكي مع هيدر x-csrf-token',
  })
  @IsOptional() @IsString()
  refreshToken?: string;
}
