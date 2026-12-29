import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiPaginationInput } from '../../../shared/inputs/pagination.input';
import { MediaKind } from '@academyos/enums';

@InputType('ApiCreateMediaUploadInput')
export class ApiCreateMediaUploadInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(255) filename: string;
  @Field(() => String) @IsString() @IsNotEmpty() mimetype: string;
  @Field(() => Int) @IsInt() @Min(1) sizeInBytes: number;
}

@InputType('ApiConfirmMediaUploadInput')
export class ApiConfirmMediaUploadInput {
  @Field(() => ID) @IsString() media: string;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) width?: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) height?: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) durationSec?: number;
}

@InputType('ApiUpdateMediaInput')
export class ApiUpdateMediaInput {
  @Field(() => ID) @IsString() media: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(255) title?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(255) alt?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) description?: string;
}

@InputType('ApiFindPlatformMediaInput')
export class ApiFindPlatformMediaInput extends ApiPaginationInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() search?: string;
  @Field(() => MediaKind, { nullable: true }) @IsOptional() @IsEnum(MediaKind) kind?: MediaKind;
}
