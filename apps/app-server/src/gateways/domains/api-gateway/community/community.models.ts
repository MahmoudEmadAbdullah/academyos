import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, ValidateNested, IsInt, IsMongoId, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { SUPPORTED_LOCALES, type SupportedLocale } from 'src/shared/constants';
import {
  COMMUNITY_LIMITS,
  COMMUNITY_LINK_KINDS,
  COMMUNITY_PROFILE_LIMITS,
  COMMUNITY_REPORT_REASONS,
  COMMUNITY_SORTS,
  COMMUNITY_TARGET_TYPES,
  CommunityReportReason,
  CommunitySort,
  CommunityTargetType,
} from '@academyos/constants';

@ObjectType('ApiCommunityText')
export class ApiCommunityText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('ApiCommunityMemberStats')
export class ApiCommunityMemberStats {
  @Field(() => Int) posts: number;
  @Field(() => Int) answers: number;
  @Field(() => Int, { description: 'إجابات اختارها أصحاب الأسئلة حلًّا' }) accepted: number;
}

@ObjectType('ApiCommunityMemberPlatform')
export class ApiCommunityMemberPlatform {
  @Field(() => String) name: string;
  @Field(() => String) url: string;
}

@ObjectType('ApiCommunityMemberCounts')
export class ApiCommunityMemberCounts {
  @Field(() => Int) followers: number;
  @Field(() => Int) following: number;
}

@ObjectType('ApiCommunityMember')
export class ApiCommunityMember {
  @Field(() => ID, { description: 'معرّف العضو في المجتمع — مش معرّف الحساب' }) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) avatarUrl: string | null;
  @Field(() => Boolean, { description: 'فريق أكاديمي أو إس' }) staff: boolean;
  @Field(() => ApiCommunityMemberPlatform, { nullable: true }) platform: ApiCommunityMemberPlatform | null;
  @Field(() => String, { nullable: true, description: 'العنوان المهني تحت الاسم' }) headline: string | null;
  @Field(() => ApiCommunityMemberStats) stats: ApiCommunityMemberStats;
  @Field(() => ApiCommunityMemberCounts) counts: ApiCommunityMemberCounts;
}

@ObjectType('ApiCommunityCategoryRef')
export class ApiCommunityCategoryRef {
  @Field(() => String) key: string;
  @Field(() => ApiCommunityText) name: ApiCommunityText;
}

@ObjectType('ApiCommunityTag')
export class ApiCommunityTag {
  @Field(() => String) key: string;
  @Field(() => ApiCommunityText) name: ApiCommunityText;
}

@ObjectType('ApiCommunityCategory')
export class ApiCommunityCategory {
  @Field(() => ID) _id: string;
  @Field(() => String) key: string;
  @Field(() => ApiCommunityText) name: ApiCommunityText;
  @Field(() => ApiCommunityText) description: ApiCommunityText;
  @Field(() => String, { description: 'question · discussion · announcement · feature' }) kind: string;
  @Field(() => Boolean) staffOnly: boolean;
  @Field(() => Boolean, { description: 'الكتابة فيه حتى لو الاشتراك خلص' }) openToInactive: boolean;
  @Field(() => Int) posts: number;
}

@ObjectType('ApiCommunityRevision')
export class ApiCommunityRevision {
  @Field(() => String, { description: 'pending · review · rejected' }) state: string;
  @Field(() => String, { nullable: true }) reasonCode: string | null;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String) body: string;
}

@ObjectType('ApiCommunityOwnState')
export class ApiCommunityOwnState {
  @Field(() => String, { description: 'pending · published · review · rejected · hidden' }) status: string;
  @Field(() => String, { nullable: true, description: 'abuse · spam · sensitive · off_topic · duplicate · unclear' }) reasonCode: string | null;
  @Field(() => Boolean) canAppeal: boolean;
  @Field(() => ApiCommunityRevision, { nullable: true, description: 'تعديل مستنّي الموافقة — الظاهر لسه النسخة القديمة' }) revision: ApiCommunityRevision | null;
}

@ObjectType('ApiCommunityCounts')
export class ApiCommunityCounts {
  @Field(() => Int) answers: number;
  @Field(() => Int) score: number;
  @Field(() => Int) views: number;
  @Field(() => Int) up: number;
  @Field(() => Int) down: number;
  @Field(() => Int) followers: number;
}

@ObjectType('ApiCommunityPostCard')
export class ApiCommunityPostCard {
  @Field(() => ID) _id: string;
  @Field(() => String) kind: string;
  @Field(() => String) title: string;
  @Field(() => String) excerpt: string;
  @Field(() => String) locale: string;
  @Field(() => ApiCommunityCategoryRef, { nullable: true }) category: ApiCommunityCategoryRef | null;
  @Field(() => [ApiCommunityTag]) tags: ApiCommunityTag[];
  @Field(() => ApiCommunityMember, { nullable: true }) author: ApiCommunityMember | null;
  @Field(() => ApiCommunityCounts) counts: ApiCommunityCounts;
  @Field(() => Boolean) solved: boolean;
  @Field(() => Boolean) pinned: boolean;
  @Field(() => Boolean) locked: boolean;
  @Field(() => String, { nullable: true, description: 'open · planned · in_progress · shipped · declined' }) featureStatus: string | null;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date) lastActivityAt: Date;
  @Field(() => ApiCommunityOwnState, { nullable: true }) own: ApiCommunityOwnState | null;
}

@ObjectType('ApiCommunityComment')
export class ApiCommunityComment {
  @Field(() => ID) _id: string;
  @Field(() => String) body: string;
  @Field(() => ApiCommunityMember, { nullable: true }) author: ApiCommunityMember | null;
  @Field(() => Boolean) mine: boolean;
  @Field(() => Date) createdAt: Date;
  @Field(() => ApiCommunityOwnState, { nullable: true }) own: ApiCommunityOwnState | null;
}

@ObjectType('ApiCommunityAnswerCounts')
export class ApiCommunityAnswerCounts {
  @Field(() => Int) up: number;
  @Field(() => Int) down: number;
  @Field(() => Int) score: number;
  @Field(() => Int) comments: number;
}

@ObjectType('ApiCommunityAnswer')
export class ApiCommunityAnswer {
  @Field(() => ID) _id: string;
  @Field(() => String) body: string;
  @Field(() => ApiCommunityMember, { nullable: true }) author: ApiCommunityMember | null;
  @Field(() => ApiCommunityAnswerCounts) counts: ApiCommunityAnswerCounts;
  @Field(() => Boolean) accepted: boolean;
  @Field(() => Boolean, { description: 'معتمدة من فريق أكاديمي أو إس' }) official: boolean;
  @Field(() => Boolean) mine: boolean;
  @Field(() => Int, { description: '1 · 0 · -1' }) myVote: number;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date, { nullable: true }) editedAt: Date | null;
  @Field(() => ApiCommunityOwnState, { nullable: true }) own: ApiCommunityOwnState | null;
  @Field(() => [ApiCommunityComment]) comments: ApiCommunityComment[];
}

@ObjectType('ApiCommunityAnswersPage')
export class ApiCommunityAnswersPage {
  @Field(() => [ApiCommunityAnswer]) items: ApiCommunityAnswer[];
  @Field(() => Boolean) hasMore: boolean;
}

@ObjectType('ApiCommunityPost')
export class ApiCommunityPost extends ApiCommunityPostCard {
  @Field(() => String) body: string;
  @Field(() => Date, { nullable: true }) editedAt: Date | null;
  @Field(() => Boolean) mine: boolean;
  @Field(() => Int) myVote: number;
  @Field(() => Boolean) following: boolean;
  @Field(() => ID, { nullable: true }) acceptedAnswer: string | null;
  @Field(() => ApiCommunityAnswersPage) answers: ApiCommunityAnswersPage;
}

@ObjectType('ApiCommunityOwnedPlatform')
export class ApiCommunityOwnedPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
}

@ObjectType('ApiCommunityMe')
export class ApiCommunityMe {
  @Field(() => ApiCommunityMember, { nullable: true }) member: ApiCommunityMember | null;
  @Field(() => String, { nullable: true, description: 'الاسم المخصّص — فاضي = اسم الحساب' }) displayName: string | null;
  @Field(() => ID, { nullable: true }) showcasePlatform: string | null;
  @Field(() => [ApiCommunityOwnedPlatform], { description: 'منصّات يملكها — اختيارات المنصّة المعروضة' }) platforms: ApiCommunityOwnedPlatform[];
  @Field(() => Boolean) canDownvote: boolean;
  @Field(() => Date, { nullable: true }) bannedUntil: Date | null;
  @Field(() => Boolean) bannedPermanently: boolean;
}

@ObjectType('ApiCommunityStats')
export class ApiCommunityStats {
  @Field(() => Int) posts: number;
  @Field(() => Int) solved: number;
  @Field(() => Int) members: number;
}

@ObjectType('ApiCommunityHome')
export class ApiCommunityHome {
  @Field(() => String, { description: 'read · write' }) access: string;
  @Field(() => Boolean) staff: boolean;
  @Field(() => Boolean, { description: 'فيه منصّة اشتراكها شغّال (مدفوع أو تجربة) — من غيرها القراءة والأقسام المفتوحة بس' }) subscriptionActive: boolean;
  @Field(() => ApiCommunityMe) me: ApiCommunityMe;
  @Field(() => [ApiCommunityCategory]) categories: ApiCommunityCategory[];
  @Field(() => [ApiCommunityTag]) tags: ApiCommunityTag[];
  @Field(() => [ApiCommunityPostCard]) pinned: ApiCommunityPostCard[];
  @Field(() => ApiCommunityStats) stats: ApiCommunityStats;
}

@ObjectType('ApiCommunityHomeResponse')
export class ApiCommunityHomeResponse extends BaseResponse {
  @Field(() => ApiCommunityHome) home: ApiCommunityHome;
}

@ObjectType('ApiCommunityPostsResponse')
export class ApiCommunityPostsResponse extends BaseResponse {
  @Field(() => [ApiCommunityPostCard]) items: ApiCommunityPostCard[];
  @Field(() => Int) total: number;
  @Field(() => Boolean) hasMore: boolean;
}

@ObjectType('ApiCommunityPostResponse')
export class ApiCommunityPostResponse extends BaseResponse {
  @Field(() => ApiCommunityPost) post: ApiCommunityPost;
}

@ObjectType('ApiCommunityAnswersResponse')
export class ApiCommunityAnswersResponse extends BaseResponse {
  @Field(() => ApiCommunityAnswersPage) answers: ApiCommunityAnswersPage;
}

@ObjectType('ApiCommunityMyAnswerPost')
export class ApiCommunityMyAnswerPost {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
}

@ObjectType('ApiCommunityMyAnswer')
export class ApiCommunityMyAnswer {
  @Field(() => ID) _id: string;
  @Field(() => String) excerpt: string;
  @Field(() => ApiCommunityMyAnswerPost, { nullable: true }) post: ApiCommunityMyAnswerPost | null;
  @Field(() => Boolean) accepted: boolean;
  @Field(() => Int) score: number;
  @Field(() => Date) createdAt: Date;
  @Field(() => ApiCommunityOwnState) own: ApiCommunityOwnState;
}

@ObjectType('ApiCommunityMyAnswersResponse')
export class ApiCommunityMyAnswersResponse extends BaseResponse {
  @Field(() => [ApiCommunityMyAnswer]) items: ApiCommunityMyAnswer[];
  @Field(() => Int) total: number;
  @Field(() => Boolean) hasMore: boolean;
}

@ObjectType('ApiCommunitySimilar')
export class ApiCommunitySimilar {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => Int) answers: number;
  @Field(() => Boolean) solved: boolean;
}

@ObjectType('ApiCommunitySimilarResponse')
export class ApiCommunitySimilarResponse extends BaseResponse {
  @Field(() => [ApiCommunitySimilar]) items: ApiCommunitySimilar[];
}

@ObjectType('ApiCommunitySavedResponse')
export class ApiCommunitySavedResponse extends BaseResponse {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'pending · published · review — المعلّق بيظهر بعد المراجعة' }) status: string;
  @Field(() => String, { nullable: true, description: 'حالة التعديل المستنّي على المنشور الظاهر' }) revisionState: string | null;
}

@ObjectType('ApiCommunityVoteResponse')
export class ApiCommunityVoteResponse extends BaseResponse {
  @Field(() => Int) up: number;
  @Field(() => Int) down: number;
  @Field(() => Int) score: number;
  @Field(() => Int) myVote: number;
}

@ObjectType('ApiCommunityAcceptResponse')
export class ApiCommunityAcceptResponse extends BaseResponse {
  @Field(() => ID, { nullable: true }) acceptedAnswer: string | null;
}

@ObjectType('ApiCommunityFollowResponse')
export class ApiCommunityFollowResponse extends BaseResponse {
  @Field(() => Boolean) following: boolean;
}

@InputType('ApiCommunityPostsInput')
export class ApiCommunityPostsInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) category?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(40) tag?: string | null;
  @Field(() => String, { nullable: true, description: COMMUNITY_SORTS.join(' · ') }) @IsOptional() @IsIn([...COMMUNITY_SORTS]) sort?: CommunitySort | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) search?: string | null;
  @Field(() => String, { nullable: true, description: 'ar · en — فاضي = كل اللغات' }) @IsOptional() @IsIn([...SUPPORTED_LOCALES]) locale?: SupportedLocale | null;
  @Field(() => ID, { nullable: true, description: 'منشورات عضو بعينه' }) @IsOptional() @IsMongoId() author?: string | null;
  @Field(() => Boolean, { nullable: true, description: 'منشورات اللي بتابعهم بس' }) @IsOptional() @IsBoolean() following?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) limit?: number | null;
}

@InputType('ApiSaveCommunityPostInput')
export class ApiSaveCommunityPostInput {
  @Field(() => ID, { nullable: true, description: 'موجود = تعديل' }) @IsOptional() @IsMongoId() id?: string | null;
  @Field(() => String, { description: 'مفتاح القسم' }) @IsString() @MaxLength(40) category: string;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.title.max + 50) title: string;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.body.max + 500) body: string;
  @Field(() => [String], { nullable: true, description: 'مفاتيح وسوم من القايمة' })
  @IsOptional() @IsArray() @ArrayMaxSize(COMMUNITY_LIMITS.tags) @IsString({ each: true }) @MaxLength(40, { each: true })
  tags?: string[] | null;
}

@InputType('ApiSaveCommunityAnswerInput')
export class ApiSaveCommunityAnswerInput {
  @Field(() => ID, { nullable: true, description: 'موجود = تعديل' }) @IsOptional() @IsMongoId() id?: string | null;
  @Field(() => ID, { nullable: true, description: 'المنشور — للإجابة الجديدة' }) @IsOptional() @IsMongoId() post?: string | null;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.answer.max + 500) body: string;
}

@InputType('ApiSaveCommunityCommentInput')
export class ApiSaveCommunityCommentInput {
  @Field(() => ID) @IsMongoId() answer: string;
  @Field(() => String) @IsString() @MaxLength(COMMUNITY_LIMITS.comment.max + 100) body: string;
}

@InputType('ApiCommunityTargetInput')
export class ApiCommunityTargetInput {
  @Field(() => String, { description: COMMUNITY_TARGET_TYPES.join(' · ') }) @IsIn([...COMMUNITY_TARGET_TYPES]) type: CommunityTargetType;
  @Field(() => ID) @IsMongoId() id: string;
}

@InputType('ApiVoteCommunityInput')
export class ApiVoteCommunityInput {
  @Field(() => String, { description: 'post · answer' }) @IsIn(['post', 'answer']) type: 'post' | 'answer';
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => Int, { description: '1 · -1 · 0 (إلغاء)' }) @IsInt() @IsIn([1, 0, -1]) value: number;
}

@InputType('ApiReportCommunityInput')
export class ApiReportCommunityInput {
  @Field(() => String, { description: COMMUNITY_TARGET_TYPES.join(' · ') }) @IsIn([...COMMUNITY_TARGET_TYPES]) type: CommunityTargetType;
  @Field(() => ID) @IsMongoId() id: string;
  @Field(() => String, { description: COMMUNITY_REPORT_REASONS.join(' · ') }) @IsIn([...COMMUNITY_REPORT_REASONS]) reason: CommunityReportReason;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(COMMUNITY_LIMITS.reportNote) note?: string | null;
}

@InputType('ApiCommunityLinkInput')
export class ApiCommunityLinkInput {
  @Field(() => String, { description: COMMUNITY_LINK_KINDS.join(' · ') }) @IsIn([...COMMUNITY_LINK_KINDS]) kind: string;
  @Field(() => String) @IsString() @MaxLength(300) url: string;
}

@InputType('ApiSaveCommunityProfileInput')
export class ApiSaveCommunityProfileInput {
  @Field(() => String, { nullable: true, description: "'' = اسم الحساب" }) @IsOptional() @IsString() @MaxLength(COMMUNITY_LIMITS.displayName.max + 20) displayName?: string | null;
  @Field(() => ID, { nullable: true, description: "'' = من غير منصّة" }) @IsOptional() @IsString() @MaxLength(40) showcasePlatform?: string | null;
  @Field(() => String, { nullable: true, description: "العنوان المهني — '' بيمسحه، وبيتراجع قبل ما يظهر" }) @IsOptional() @IsString() @MaxLength(COMMUNITY_PROFILE_LIMITS.headline + 20) headline?: string | null;
  @Field(() => String, { nullable: true, description: "النبذة — '' بتمسحها، وبتتراجع قبل ما تظهر" }) @IsOptional() @IsString() @MaxLength(COMMUNITY_PROFILE_LIMITS.bio + 100) bio?: string | null;
  @Field(() => [ApiCommunityLinkInput], { nullable: true, description: 'بتستبدل القايمة كلها — من مواقع معروفة بس' })
  @IsOptional() @IsArray() @ArrayMaxSize(COMMUNITY_PROFILE_LIMITS.links) @ValidateNested({ each: true }) @Type(() => ApiCommunityLinkInput)
  links?: ApiCommunityLinkInput[] | null;
}

@ObjectType('ApiCommunityLink')
export class ApiCommunityLink {
  @Field(() => String, { description: COMMUNITY_LINK_KINDS.join(' · ') }) kind: string;
  @Field(() => String) url: string;
}

@ObjectType('ApiCommunityProfilePending')
export class ApiCommunityProfilePending {
  @Field(() => String, { description: 'pending · review · rejected' }) state: string;
  @Field(() => String, { nullable: true }) reasonCode: string | null;
  @Field(() => String, { nullable: true }) headline: string | null;
  @Field(() => String, { nullable: true }) bio: string | null;
  @Field(() => [ApiCommunityLink]) links: ApiCommunityLink[];
}

@ObjectType('ApiCommunityProfileCategory')
export class ApiCommunityProfileCategory {
  @Field(() => String) key: string;
  @Field(() => ApiCommunityText) name: ApiCommunityText;
  @Field(() => Int) posts: number;
}

@ObjectType('ApiCommunityProfile')
export class ApiCommunityProfile {
  @Field(() => ApiCommunityMember) member: ApiCommunityMember;
  @Field(() => String, { nullable: true }) bio: string | null;
  @Field(() => [ApiCommunityLink]) links: ApiCommunityLink[];
  @Field(() => Date, { nullable: true }) joinedAt: Date | null;
  @Field(() => Boolean) mine: boolean;
  @Field(() => Boolean) following: boolean;
  @Field(() => Boolean) followsMe: boolean;
  @Field(() => Int, { description: 'صافي الأصوات على مساهماته المنشورة' }) reputation: number;
  @Field(() => [ApiCommunityProfileCategory]) topCategories: ApiCommunityProfileCategory[];
  @Field(() => ApiCommunityProfilePending, { nullable: true, description: 'لصاحب الملف بس' }) pending: ApiCommunityProfilePending | null;
}

@ObjectType('ApiCommunityProfileResponse')
export class ApiCommunityProfileResponse extends BaseResponse {
  @Field(() => ApiCommunityProfile) profile: ApiCommunityProfile;
}

@ObjectType('ApiCommunityFollowRow')
export class ApiCommunityFollowRow {
  @Field(() => ApiCommunityMember) member: ApiCommunityMember;
  @Field(() => Boolean) following: boolean;
  @Field(() => Boolean) mine: boolean;
}

@ObjectType('ApiCommunityFollowsResponse')
export class ApiCommunityFollowsResponse extends BaseResponse {
  @Field(() => [ApiCommunityFollowRow]) items: ApiCommunityFollowRow[];
  @Field(() => Boolean) hasMore: boolean;
}

@ObjectType('ApiCommunityMemberAnswer')
export class ApiCommunityMemberAnswer {
  @Field(() => ID) _id: string;
  @Field(() => String) excerpt: string;
  @Field(() => ApiCommunityMyAnswerPost) post: ApiCommunityMyAnswerPost;
  @Field(() => Boolean) accepted: boolean;
  @Field(() => Boolean) official: boolean;
  @Field(() => Int) score: number;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiCommunityMemberAnswersResponse')
export class ApiCommunityMemberAnswersResponse extends BaseResponse {
  @Field(() => [ApiCommunityMemberAnswer]) items: ApiCommunityMemberAnswer[];
  @Field(() => Boolean) hasMore: boolean;
}

@ObjectType('ApiCommunityTopMember')
export class ApiCommunityTopMember {
  @Field(() => ApiCommunityMember) member: ApiCommunityMember;
  @Field(() => Int) points: number;
  @Field(() => Boolean) following: boolean;
}

@ObjectType('ApiCommunityTopMembersResponse')
export class ApiCommunityTopMembersResponse extends BaseResponse {
  @Field(() => [ApiCommunityTopMember]) items: ApiCommunityTopMember[];
}

@ObjectType('ApiCommunityMemberFollowResponse')
export class ApiCommunityMemberFollowResponse extends BaseResponse {
  @Field(() => Boolean) following: boolean;
  @Field(() => Int) followers: number;
}

