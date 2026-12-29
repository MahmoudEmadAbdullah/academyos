import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformStage } from '@academyos/enums';

@ObjectType()
export class ApiPlatformMetrics {
  @Field(() => Int) coursesPublished: number;
  @Field(() => Int) studentsTotal: number;
  @Field(() => Int) enrollmentsTotal: number;
  @Field(() => Int) enrollments30: number;
  @Field(() => Int, { description: 'الـ٣٠ يومًا اللي قبل آخر ٣٠' }) enrollmentsPrev30: number;
  @Field(() => Int) enrollments90: number;
  @Field(() => Float) revenue30Minor: number;
  @Field(() => Int) lessonsCompleted30: number;
  @Field(() => Int, { description: 'طلاب مختلفين بدأوا أو كمّلوا درسًا في ٣٠ يومًا' }) activeLearners30: number;
  @Field(() => Int) visits30: number;
  @Field(() => Int) ageDays: number;
  @Field(() => Date) calculatedAt: Date;
}

@ObjectType()
export class ApiPlatformHealth {
  @Field(() => PlatformStage)
  stage: PlatformStage;

  @Field(() => Date, { description: 'من إمتى وهي في المرحلة دي' })
  since: Date;

  @Field(() => Date)
  evaluatedAt: Date;

  @Field(() => ApiPlatformMetrics, { nullable: true })
  metrics: ApiPlatformMetrics | null;
}

@ObjectType()
export class ApiPlatformHealthResponse extends BaseResponse {
  @Field(() => ApiPlatformHealth, { nullable: true })
  data: ApiPlatformHealth | null;
}
