import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { PlatformAccountStatus } from '@academyos/enums';

registerEnumType(PlatformAccountStatus, { name: 'ApiPlatformAccountStatus' });

@ObjectType('ApiPlatformStudent')
export class ApiPlatformStudent {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) displayName: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => PlatformAccountStatus) status: PlatformAccountStatus;
  @Field(() => Date) joinedAt: Date;
  @Field(() => Date, { nullable: true }) lastSeenAt: Date | null;
  @Field(() => Boolean) blocked: boolean;
}

@ObjectType('ApiPlatformStudentsResponse')
export class ApiPlatformStudentsResponse extends BaseResponse {
  @Field(() => [ApiPlatformStudent]) data: ApiPlatformStudent[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType('ApiPlatformStudentResponse')
export class ApiPlatformStudentResponse extends BaseResponse {
  @Field(() => ApiPlatformStudent) student: ApiPlatformStudent;
}

@ObjectType('ApiPlatformStudentsSummary')
export class ApiPlatformStudentsSummary {
  @Field(() => Int) total: number;
  @Field(() => Int) active: number;
  @Field(() => Int) suspended: number;
  @Field(() => Int, { description: 'انضمّوا في آخر ٣٠ يوم' }) recent: number;
}

@ObjectType('ApiPlatformStudentsSummaryResponse')
export class ApiPlatformStudentsSummaryResponse extends BaseResponse {
  @Field(() => ApiPlatformStudentsSummary) summary: ApiPlatformStudentsSummary;
}

@ObjectType('ApiAddStudentResponse')
export class ApiAddStudentResponse extends BaseResponse {
  @Field(() => ID, { description: 'تسجيل الطالب في المنصّة (`PlatformAccount`)' }) student: string;
}
