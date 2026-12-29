import { Field, ID, InputType, Int } from '@nestjs/graphql';
import {
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { EventRecordType } from '@academyos/enums';

@InputType()
export class ApiFindPlatformEventsInput {
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @Field(() => Int, { nullable: true, defaultValue: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @Field(() => EventRecordType, { nullable: true })
  @IsOptional()
  @IsEnum(EventRecordType)
  recordType?: EventRecordType;

  @Field(() => ID, { nullable: true, description: 'حركة طالب أو موظّف بعينه' })
  @IsOptional()
  @IsMongoId()
  actor?: string;
}
