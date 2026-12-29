import {
  Field,
  Float,
  ID,
  InputType,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { IsDate, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiActivityTab } from '@academyos/enums';

registerEnumType(ApiActivityTab, {
  name: 'ApiActivityTab',
  description: 'تغييرات الفريق أو حركة الطلاب',
});

@InputType()
export class ApiOverviewActivityInput {
  @IsEnum(ApiActivityTab)
  @Field(() => ApiActivityTab)
  tab: ApiActivityTab;

  @IsOptional()
  @IsDate()
  @Field(() => Date, { nullable: true })
  before?: Date | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  @Field(() => Int, { nullable: true })
  limit?: number | null;
}

@ObjectType()
export class ApiActivityChange {
  @Field(() => String) field: string;
  @Field(() => String, { nullable: true }) before: string | null;
  @Field(() => String, { nullable: true }) after: string | null;
}

@ObjectType()
export class ApiActivityActor {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Boolean, { description: 'مالك المنصّة' }) owner: boolean;
}

@ObjectType()
export class ApiActivityEntry {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'اسم العملية أو حدث الأعمال' })
  type: string;
  @Field(() => String, {
    description:
      'القسم: students · attendance · money · content · schedule · team · settings',
  })
  area: string;
  @Field(() => Date) occurredAt: Date;
  @Field(() => Int) count: number;
  @Field(() => ApiActivityActor) actor: ApiActivityActor;
  @Field(() => String, { nullable: true, description: 'اسم الطالب المقصود' })
  account: string | null;
  @Field(() => String, { nullable: true }) subject: string | null;
  @Field(() => String, { nullable: true }) context: string | null;
  @Field(() => [ApiActivityChange]) changes: ApiActivityChange[];
  @Field(() => String, { nullable: true }) reason: string | null;
  @Field(() => Float, { nullable: true }) amountMinor: number | null;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Boolean, { description: 'اتعمل في جلسة دعم من فريق أكاديمي أو إس' })
  support: boolean;
}

@ObjectType()
export class ApiOverviewActivityResponse extends BaseResponse {
  @Field(() => [ApiActivityEntry]) entries: ApiActivityEntry[];
  @Field(() => Boolean) hasMore: boolean;
  @Field(() => Boolean) students: boolean;
}
