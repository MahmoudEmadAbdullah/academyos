import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiStoreCourse } from '../../courses/models/course.model';
import { AccessReason, EntitlementScope, EntitlementSource } from '@academyos/enums';

registerEnumType(EntitlementScope, { name: 'ApiEntitlementScope' });
registerEnumType(EntitlementSource, { name: 'ApiEntitlementSource' });
registerEnumType(AccessReason, { name: 'ApiAccessReason' });

@ObjectType('ApiGroupStats')
export class ApiGroupStats {
  @Field(() => Int) members: number;
  @Field(() => Int, { description: 'تصاريح سارية' }) grants: number;
  @Field(() => Int, { description: 'أكواد لسه بتشتغل' }) activeCodes: number;
}

@ObjectType('ApiStudentGroup')
export class ApiStudentGroup {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) color: string | null;
  @Field(() => ApiGroupStats, { nullable: true }) stats?: ApiGroupStats | null;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('ApiEntitlementCourse')
export class ApiEntitlementCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
}

@ObjectType('ApiEntitlement')
export class ApiEntitlement {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => EntitlementScope) scope: EntitlementScope;
  @Field(() => ApiEntitlementCourse, { nullable: true, description: 'مع `COURSE` بس' })
  course: ApiEntitlementCourse | null;
  @Field(() => [ApiEntitlementCourse], { description: 'مع `COURSES` — كورسات الباقة' })
  courses: ApiEntitlementCourse[];
  @Field(() => EntitlementSource) source: EntitlementSource;
  @Field(() => ID, { nullable: true }) student: string | null;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date, { nullable: true, description: '`null` = من غير نهاية' }) endsAt: Date | null;
}

@ObjectType('ApiJoinCode')
export class ApiJoinCode {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) code: string;
  @Field(() => Int) maxUses: number;
  @Field(() => Int) uses: number;
  @Field(() => Date) expiresAt: Date;
  @Field(() => Boolean) disabled: boolean;
  @Field(() => Boolean, { description: 'بيقبل طلاب دلوقتي — مش مقفول ولا خلص ولا اتملى' })
  active: boolean;
}

@ObjectType('ApiStudentGroupsResponse')
export class ApiStudentGroupsResponse extends BaseResponse {
  @Field(() => [ApiStudentGroup]) groups: ApiStudentGroup[];
}

@ObjectType('ApiStudentGroupResponse')
export class ApiStudentGroupResponse extends BaseResponse {
  @Field(() => ApiStudentGroup) group: ApiStudentGroup;
  @Field(() => [ApiEntitlement]) grants: ApiEntitlement[];
  @Field(() => [ApiJoinCode]) codes: ApiJoinCode[];
}

@ObjectType('ApiGroupMembershipPeriod')
export class ApiGroupMembershipPeriod {
  @Field(() => ID) group: string;
  @Field(() => String, { nullable: true, description: 'اسم المجموعة — فاضي لو اتحذفت' }) groupName: string | null;
  @Field(() => Date) startsAt: Date;
  @Field(() => Date, { nullable: true, description: 'فاضي = عضو دلوقتي' }) endsAt: Date | null;
  @Field(() => String, { description: 'manual · join_code · moved · admin · backfill' }) source: string;
  @Field(() => String, { nullable: true, description: 'manual · moved · group_deleted' }) endReason: string | null;
}

@ObjectType('ApiStudentAccessResponse')
export class ApiStudentAccessResponse extends BaseResponse {
  @Field(() => [ApiStudentGroup]) groups: ApiStudentGroup[];
  @Field(() => [ApiEntitlement]) grants: ApiEntitlement[];
  @Field(() => [ApiGroupMembershipPeriod], { description: 'فترات عضويته في المجموعات — من دخل لحد ما خرج' })
  memberships: ApiGroupMembershipPeriod[];
}

@ObjectType('ApiEntitlementResponse')
export class ApiEntitlementResponse extends BaseResponse {
  @Field(() => ApiEntitlement) entitlement: ApiEntitlement;
}

@ObjectType('ApiJoinCodeResponse')
export class ApiJoinCodeResponse extends BaseResponse {
  @Field(() => ApiJoinCode) code: ApiJoinCode;
}

@ObjectType('ApiAccessActionResponse')
export class ApiAccessActionResponse extends BaseResponse {
  @Field(() => Int, { nullable: true, description: 'عدد اللي اتأثّروا' }) affected?: number | null;
}

@ObjectType('ApiStoreAccess')
export class ApiStoreAccess {
  @Field(() => Boolean) allowed: boolean;
  @Field(() => AccessReason) reason: AccessReason;
  @Field(() => Date, { nullable: true, description: 'مفتوح لحد إمتى — `null` من غير نهاية' })
  endsAt: Date | null;
}

@ObjectType('ApiStoreAccessResponse')
export class ApiStoreAccessResponse extends BaseResponse {
  @Field(() => ApiStoreAccess) access: ApiStoreAccess;
}

@ObjectType('ApiRedeemJoinCodeResponse')
export class ApiRedeemJoinCodeResponse extends BaseResponse {
  @Field(() => String, { description: 'اسم المجموعة اللي دخلها' }) group: string;
}

@ObjectType('ApiMyCourse')
export class ApiMyCourse {
  @Field(() => ApiStoreCourse) course: ApiStoreCourse;
  @Field(() => Date, { nullable: true }) endsAt: Date | null;
}

@ObjectType('ApiMyCoursesResponse')
export class ApiMyCoursesResponse extends BaseResponse {
  @Field(() => [ApiMyCourse]) courses: ApiMyCourse[];
}
