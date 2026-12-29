import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

@InputType('AdminRefreshTokenInput')
export class AdminRefreshTokenInput {
  @Field(() => String, { nullable: true, description: 'لو مش مبعوت بيتقرا من الكوكي مع x-csrf-token' })
  @IsOptional() @IsString()
  refreshToken?: string;
}
