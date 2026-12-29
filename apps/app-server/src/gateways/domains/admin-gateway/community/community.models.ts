import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsMongoId, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { type CommunityQueueBucket } from 'src/domains/community/admin-community/services';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import { COMMUNITY_BAN_DURATIONS, COMMUNITY_FEATURE_STATUSES, COMMUNITY_LIMITS, COMMUNITY_POST_KINDS, COMMUNITY_QUEUE_BUCKETS, COMMUNITY_REASON_CODES, COMMUNITY_STATUSES, COMMUNITY_TARGET_TYPES, CommunityBanDuration, CommunityFeatureStatus, CommunityPostKind, CommunityReasonCode, CommunityStatus, CommunityTargetType } from '@academyos/constants';

@ObjectType('AdminCommunityText')
export class AdminCommunityText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('AdminCommunityAuthorStats')
export class AdminCommunityAuthorStats {
  @Field(() => Int) posts: number;
  @Field(() => Int) answers: number;
  @Field(() => Int) accepted: number;
}

@ObjectType('AdminCommunityAuthor')
export class AdminCommunityAuthor {
  @Field(() => ID) memberId: string;
  @Field(() => ID) userId: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) displayName: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => Boolean) staff: boolean;
  @Field(() => Boolean) banned: boolean;
  @Field(() => AdminCommunityAuthorStats) stats: AdminCommunityAuthorStats;
}

@ObjectType('AdminCommunityPostRef')
export class AdminCommunityPostRef {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
}

@ObjectType('AdminCommunityModeration')
export class AdminCommunityModeration {
  @Field(() => String, { nullable: true, description: 'ai · admin · system' }) by: string | null;
  @Field(() => String, { nullable: true, description: 'approve · reject · review' }) verdict: string | null;
  @Field(() => String, { nullable: true }) reasonCode: string | null;
  @Field(() => Int, { nullable: true, description: 'درجة النموذج ٠–١٠٠' }) score: number | null;
  @Field(() => String, { nullable: true, description: 'ملاحظة النموذج أو المشرف — للإدارة بس' }) note: string | null;
  @Field(() => Date, { nullable: true }) at: Date | null;
}

@ObjectType('AdminCommunityReportReason')
export class AdminCommunityReportReason {
  @Field(() => String) reason: string;
  @Field(() => Int) count: number;
}

@ObjectType('AdminCommunityReports')
export class AdminCommunityReports {
  @Field(() => Int) open: number;
  @Field(() => [AdminCommunityReportReason]) reasons: AdminCommunityReportReason[];
  @Field(() => [String]) notes: string[];
}

@ObjectType('AdminCommunityRevision')
export class AdminCommunityRevision {
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String) body: string;
  @Field(() => String) state: string;
}

@ObjectType('AdminCommunityQueueItem')
export class AdminCommunityQueueItem {
  @Field(() => String, { description: 'post · answer · comment · profile' }) type: string;
  @Field(() => ID) _id: string;
  @Field(() => AdminCommunityPostRef, { nullable: true }) post: AdminCommunityPostRef | null;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String) body: string;
  @Field(() => AdminCommunityRevision, { nullable: true }) revision: AdminCommunityRevision | null;
  @Field(() => String) status: string;
  @Field(() => String, { description: 'reported · auto_hidden · appeal · revision · profile · ai_unsure · stuck' }) reason: string;
  @Field(() => AdminCommunityAuthor, { nullable: true }) author: AdminCommunityAuthor | null;
  @Field(() => AdminCommunityModeration) moderation: AdminCommunityModeration;
  @Field(() => AdminCommunityReports) reports: AdminCommunityReports;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('AdminCommunityQueueCounts')
export class AdminCommunityQueueCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) reported: number;
  @Field(() => Int) review: number;
  @Field(() => Int) stuck: number;
}

@ObjectType('AdminCommunityQueueResponse')
export class AdminCommunityQueueResponse extends BaseResponse {
  @Field(() => [AdminCommunityQueueItem]) items: AdminCommunityQueueItem[];
  @Field(() => AdminCommunityQueueCounts) counts: AdminCommunityQueueCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminCommunityContentModeration')
export class AdminCommunityContentModeration {
  @Field(() => String, { nullable: true }) by: string | null;
  @Field(() => String, { nullable: true }) verdict: string | null;
  @Field(() => String, { nullable: true }) reasonCode: string | null;
  @Field(() => Int, { nullable: true }) score: number | null;
}

@ObjectType('AdminCommunityContentItem')
export class AdminCommunityContentItem {
  @Field(() => String) type: string;
  @Field(() => ID) _id: string;
  @Field(() => AdminCommunityPostRef, { nullable: true }) post: AdminCommunityPostRef | null;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String) excerpt: string;
  @Field(() => String) status: string;
  @Field(() => AdminCommunityAuthor, { nullable: true }) author: AdminCommunityAuthor | null;
  @Field(() => Boolean) pinned: boolean;
  @Field(() => Boolean) locked: boolean;
  @Field(() => Boolean) official: boolean;
  @Field(() => String, { nullable: true }) featureStatus: string | null;
  @Field(() => Int) score: number;
  @Field(() => Int) answers: number;
  @Field(() => Int) openReports: number;
  @Field(() => AdminCommunityContentModeration) moderation: AdminCommunityContentModeration;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('AdminCommunityStatusCounts')
export class AdminCommunityStatusCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) pending: number;
  @Field(() => Int) published: number;
  @Field(() => Int) review: number;
  @Field(() => Int) rejected: number;
  @Field(() => Int) hidden: number;
  @Field(() => Int) removed: number;
}

@ObjectType('AdminCommunityContentResponse')
export class AdminCommunityContentResponse extends BaseResponse {
  @Field(() => [AdminCommunityContentItem]) items: AdminCommunityContentItem[];
  @Field(() => AdminCommunityStatusCounts) counts: AdminCommunityStatusCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminCommunityBan')
export class AdminCommunityBan {
  @Field(() => Date, { nullable: true }) until: Date | null;
  @Field(() => Boolean) permanent: boolean;
  @Field(() => String) reason: string;
  @Field(() => Boolean, { description: 'من الإنذارات مش من مشرف' }) auto: boolean;
  @Field(() => Date) at: Date;
}

@ObjectType('AdminCommunityMember')
export class AdminCommunityMember {
  @Field(() => AdminCommunityAuthor) author: AdminCommunityAuthor;
  @Field(() => AdminCommunityBan, { nullable: true }) ban: AdminCommunityBan | null;
  @Field(() => Int, { description: 'رفضات بسبب إساءة أو إعلان في ٣٠ يومًا' }) strikes: number;
  @Field(() => Date, { nullable: true }) joinedAt: Date | null;
}

@ObjectType('AdminCommunityMembersResponse')
export class AdminCommunityMembersResponse extends BaseResponse {
  @Field(() => [AdminCommunityMember]) members: AdminCommunityMember[];
}

@ObjectType('AdminCommunityCategory')
export class AdminCommunityCategory {
  @Field(() => ID) _id: string;
  @Field(() => String) key: string;
  @Field(() => AdminCommunityText) name: AdminCommunityText;
  @Field(() => AdminCommunityText) description: AdminCommunityText;
  @Field(() => String) kind: string;
  @Field(() => Boolean) staffOnly: boolean;
  @Field(() => Boolean) openToInactive: boolean;
  @Field(() => Int) order: number;
  @Field(() => Boolean) hidden: boolean;
  @Field(() => Int) posts: number;
}

@ObjectType('AdminCommunityTag')
export class AdminCommunityTag {
  @Field(() => ID) _id: string;
  @Field(() => String) key: string;
  @Field(() => AdminCommunityText) name: AdminCommunityText;
  @Field(() => Int) order: number;
  @Field(() => Boolean) hidden: boolean;
  @Field(() => Int) posts: number;
}

@ObjectType('AdminCommunityTaxonomyResponse')
export class AdminCommunityTaxonomyResponse extends BaseResponse {
  @Field(() => [AdminCommunityCategory]) categories: AdminCommunityCategory[];
  @Field(() => [AdminCommunityTag]) tags: AdminCommunityTag[];
}

@ObjectType('AdminCommunityLogAdmin')
export class AdminCommunityLogAdmin {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('AdminCommunityLogEntry')
export class AdminCommunityLogEntry {
  @Field(() => ID) _id: string;
  @Field(() => String) targetType: string;
  @Field(() => ID) target: string;
  @Field(() => String) action: string;
  @Field(() => String) by: string;
  @Field(() => AdminCommunityLogAdmin, { nullable: true }) admin: AdminCommunityLogAdmin | null;
  @Field(() => String, { nullable: true }) reasonCode: string | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('AdminCommunityLogResponse')
export class AdminCommunityLogResponse extends BaseResponse {
  @Field(() => [AdminCommunityLogEntry]) entries: AdminCommunityLogEntry[];
}

@ObjectType('AdminCommunityAiStats')
export class AdminCommunityAiStats {
  @Field(() => Int, { description: 'موافقة أو رفض من النموذج' }) decided: number;
  @Field(() => Int, { description: 'حوّلها لبني آدم' }) review: number;
  @Field(() => Int, { description: 'مشرف عكس حكمه' }) overturned: number;
}

@ObjectType('AdminCommunityTopCategory')
export class AdminCommunityTopCategory {
  @Field(() => String) key: string;
  @Field(() => AdminCommunityText) name: AdminCommunityText;
  @Field(() => Int) posts: number;
}

@ObjectType('AdminCommunityOverview')
export class AdminCommunityOverview {
  @Field(() => Int) windowDays: number;
  @Field(() => Int) members: number;
  @Field(() => Int) activeMembers: number;
  @Field(() => Int) posts: number;
  @Field(() => Int) answers: number;
  @Field(() => Int) questions: number;
  @Field(() => Int) solved: number;
  @Field(() => Int) answeredWithin24h: number;
  @Field(() => Float, { nullable: true }) medianFirstAnswerHours: number | null;
  @Field(() => AdminCommunityAiStats) ai: AdminCommunityAiStats;
  @Field(() => [AdminCommunityTopCategory]) topCategories: AdminCommunityTopCategory[];
  @Field(() => Int, { description: 'أعضاء من حسابات الفريق (مستثنين افتراضيًّا)' }) internalMembers: number;
}

@ObjectType('AdminCommunityOverviewResponse')
export class AdminCommunityOverviewResponse extends BaseResponse {
  @Field(() => AdminCommunityOverview) overview: AdminCommunityOverview;
}

@InputType('AdminCommunityQueueInput')
export class AdminCommunityQueueInput {
  @Field(() => String, { nullable: true, description: COMMUNITY_QUEUE_BUCKETS.join(' · ') }) @IsOptional() @IsIn([...COMMUNITY_QUEUE_BUCKETS]) bucket?: CommunityQueueBucket | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...COMMUNITY_TARGET_TYPES]) type?: CommunityTargetType | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
}

@InputType('AdminCommunityContentInput')
export class AdminCommunityContentInput {
  @Field(() => String, { description: COMMUNITY_TARGET_TYPES.join(' · ') }) @IsIn([...COMMUNITY_TARGET_TYPES]) type: CommunityTargetType;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...COMMUNITY_STATUSES]) status?: CommunityStatus | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) category?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) search?: string | null;
  @Field(() => ID, { nullable: true, description: 'معرّف العضو' }) @IsOptional() @IsMongoId() member?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
}

@InputType('AdminModerateCommunityInput')
export class AdminModerateCommunityInput {
  @Field(() => String, { description: 'post · answer · comment · profile (id = العضو)' }) @IsIn([...COMMUNITY_TARGET_TYPES, 'profile']) type: CommunityTargetType | 'profile';
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => String, { description: 'approve · reject · hide · restore' }) @IsIn(['approve', 'reject', 'hide', 'restore']) action: 'approve' | 'reject' | 'hide' | 'restore';
  @Field(() => String, { nullable: true, description: COMMUNITY_REASON_CODES.join(' · ') }) @IsOptional() @IsIn([...COMMUNITY_REASON_CODES]) reasonCode?: CommunityReasonCode | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(COMMUNITY_LIMITS.adminNote) note?: string | null;
  @Field(() => Boolean, { nullable: true, description: 'الحكم على التعديل المستنّي' }) @IsOptional() @IsBoolean() revision?: boolean | null;
}

@InputType('AdminUpdateCommunityPostInput')
export class AdminUpdateCommunityPostInput {
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() pinned?: boolean | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() locked?: boolean | null;
  @Field(() => String, { nullable: true, description: 'مفتاح القسم' }) @IsOptional() @IsString() @MaxLength(40) category?: string | null;
  @Field(() => String, { nullable: true, description: COMMUNITY_FEATURE_STATUSES.join(' · ') }) @IsOptional() @IsIn([...COMMUNITY_FEATURE_STATUSES]) featureStatus?: CommunityFeatureStatus | null;
}

@InputType('AdminBanCommunityMemberInput')
export class AdminBanCommunityMemberInput {
  @Field(() => ID) @IsMongoId() member: string;
  @Field(() => String, { description: COMMUNITY_BAN_DURATIONS.join(' · ') }) @IsIn([...COMMUNITY_BAN_DURATIONS]) duration: CommunityBanDuration;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.adminNote) reason: string;
}

@InputType('AdminCommunityTextInput')
export class AdminCommunityTextInput {
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.categoryDescription) ar: string;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.categoryDescription) en: string;
}

@InputType('AdminSaveCommunityCategoryInput')
export class AdminSaveCommunityCategoryInput {
  @Field(() => ID, { nullable: true, description: 'موجود = تعديل' }) @IsOptional() @IsMongoId() id?: string | null;
  @Field(() => String, { nullable: true, description: 'للإنشاء بس — مابيتغيّرش' }) @IsOptional() @IsString() @MaxLength(40) key?: string | null;
  @Field(() => AdminCommunityTextInput) @ValidateNested() @Type(() => AdminCommunityTextInput) name: AdminCommunityTextInput;
  @Field(() => AdminCommunityTextInput) @ValidateNested() @Type(() => AdminCommunityTextInput) description: AdminCommunityTextInput;
  @Field(() => String, { description: COMMUNITY_POST_KINDS.join(' · ') }) @IsIn([...COMMUNITY_POST_KINDS]) kind: CommunityPostKind;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() staffOnly?: boolean | null;
  @Field(() => Boolean, { nullable: true, description: 'الكتابة فيه حتى لو اشتراك العضو خلص' }) @IsOptional() @IsBoolean() openToInactive?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() hidden?: boolean | null;
}

@InputType('AdminSaveCommunityTagInput')
export class AdminSaveCommunityTagInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() id?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) key?: string | null;
  @Field(() => AdminCommunityTextInput) @ValidateNested() @Type(() => AdminCommunityTextInput) name: AdminCommunityTextInput;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() hidden?: boolean | null;
}
