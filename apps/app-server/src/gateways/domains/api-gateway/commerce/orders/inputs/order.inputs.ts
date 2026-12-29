import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { OrderStatus } from '@academyos/enums';

@InputType('ApiFindPlatformOrdersInput')
export class ApiFindPlatformOrdersInput {
  @Field(() => OrderStatus, { nullable: true }) @IsOptional() @IsEnum(OrderStatus) status?: OrderStatus;
  @Field(() => String, { nullable: true, description: 'كود الطلب أو اسم الطالب أو بريده' })
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number;
}
