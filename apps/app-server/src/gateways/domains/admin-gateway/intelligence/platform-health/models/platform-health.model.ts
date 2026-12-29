import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { PlatformStage, PlatformStatus } from '@academyos/enums';

@ObjectType('AdminPlatformMetrics')
export class AdminPlatformMetrics {
  @Field(() => Int) coursesPublished: number;
  @Field(() => Int) studentsTotal: number;
  @Field(() => Int) enrollmentsTotal: number;
  @Field(() => Int) enrollments30: number;
  @Field(() => Int) enrollmentsPrev30: number;
  @Field(() => Int) enrollments90: number;
  @Field(() => Float) revenue30Minor: number;
  @Field(() => Int) lessonsCompleted30: number;
  @Field(() => Int) activeLearners30: number;
  @Field(() => Int) visits30: number;
  @Field(() => Int) ageDays: number;
  @Field(() => Date) calculatedAt: Date;
}

@ObjectType('AdminHealthPlatform')
export class AdminHealthPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => PlatformStatus) status: PlatformStatus;
}

@ObjectType('AdminPlatformHealth')
export class AdminPlatformHealth {
  @Field(() => AdminHealthPlatform, { nullable: true }) platform: AdminHealthPlatform | null;
  @Field(() => PlatformStage) stage: PlatformStage;
  @Field(() => Int) stageVersion: number;
  @Field(() => Date) since: Date;
  @Field(() => Date) evaluatedAt: Date;
  @Field(() => AdminPlatformMetrics, { nullable: true }) metrics: AdminPlatformMetrics | null;
}

@ObjectType('AdminPlatformsHealthResponse')
export class AdminPlatformsHealthResponse extends BaseResponse {
  @Field(() => [AdminPlatformHealth]) data: AdminPlatformHealth[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminRecomputeHealthResponse')
export class AdminRecomputeHealthResponse extends BaseResponse {
  @Field(() => Int) evaluated: number;
  @Field(() => Int) changed: number;
  @Field(() => Int) failed: number;
}
