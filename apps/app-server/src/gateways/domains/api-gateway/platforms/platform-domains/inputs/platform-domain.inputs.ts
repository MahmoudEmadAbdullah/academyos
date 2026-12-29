import { Field, ID, InputType } from '@nestjs/graphql';
import { IsBoolean, IsString } from 'class-validator';

@InputType('ApiTogglePlatformDomainInput')
export class ApiTogglePlatformDomainInput {
  @Field(() => ID) @IsString() domain: string;
  @Field(() => Boolean) @IsBoolean() enabled: boolean;
}
