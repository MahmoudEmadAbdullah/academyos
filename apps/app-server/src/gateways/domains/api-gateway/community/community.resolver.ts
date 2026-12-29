import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  AcceptCommunityAnswerService,
  AppealCommunityRejectionService,
  DeleteCommunityContentService,
  FindCommunityAnswersService,
  FindCommunityHomeService,
  FindCommunityPostService,
  FindCommunityPostsService,
  FindMyCommunityContentService,
  FindSimilarCommunityPostsService,
  FollowCommunityPostService,
  FindCommunityFollowsService,
  FindCommunityMemberAnswersService,
  FindCommunityProfileService,
  FindCommunityTopMembersService,
  FollowCommunityMemberService,
  ReportCommunityContentService,
  SaveCommunityAnswerService,
  SaveCommunityCommentService,
  SaveCommunityPostService,
  SaveCommunityProfileService,
  VoteCommunityService,
} from 'src/domains/community/community/services';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { requestLocale } from 'src/shared/i18n/request-locale';
import {
  ApiCommunityAcceptResponse,
  ApiCommunityAnswersResponse,
  ApiCommunityFollowResponse,
  ApiCommunityFollowsResponse,
  ApiCommunityMemberAnswersResponse,
  ApiCommunityMemberFollowResponse,
  ApiCommunityProfileResponse,
  ApiCommunityTopMembersResponse,
  ApiCommunityHomeResponse,
  ApiCommunityMyAnswersResponse,
  ApiCommunityPostResponse,
  ApiCommunityPostsInput,
  ApiCommunityPostsResponse,
  ApiCommunitySavedResponse,
  ApiCommunitySimilarResponse,
  ApiCommunityTargetInput,
  ApiCommunityVoteResponse,
  ApiReportCommunityInput,
  ApiSaveCommunityAnswerInput,
  ApiSaveCommunityCommentInput,
  ApiSaveCommunityPostInput,
  ApiSaveCommunityProfileInput,
  ApiVoteCommunityInput,
} from './community.models';

type Me = { _id: unknown };
const id = (user: Me) => String(user._id);

@UseGuards(GqlAuthGuard)
@Resolver()
export class CommunityResolver {
  constructor(
    private readonly findHome: FindCommunityHomeService,
    private readonly findPosts: FindCommunityPostsService,
    private readonly findPost: FindCommunityPostService,
    private readonly findAnswers: FindCommunityAnswersService,
    private readonly findMine: FindMyCommunityContentService,
    private readonly findSimilar: FindSimilarCommunityPostsService,
    private readonly savePost: SaveCommunityPostService,
    private readonly saveAnswer: SaveCommunityAnswerService,
    private readonly saveComment: SaveCommunityCommentService,
    private readonly deleteContent: DeleteCommunityContentService,
    private readonly vote: VoteCommunityService,
    private readonly accept: AcceptCommunityAnswerService,
    private readonly follow: FollowCommunityPostService,
    private readonly report: ReportCommunityContentService,
    private readonly appeal: AppealCommunityRejectionService,
    private readonly saveProfile: SaveCommunityProfileService,
    private readonly findProfile: FindCommunityProfileService,
    private readonly findFollows: FindCommunityFollowsService,
    private readonly findMemberAnswers: FindCommunityMemberAnswersService,
    private readonly findTopMembers: FindCommunityTopMembersService,
    private readonly followMember: FollowCommunityMemberService,
  ) {}

  @Query(() => ApiCommunityProfileResponse, { name: 'communityProfile', description: 'ملف عضو — من غير بريد ولا تليفون' })
  async communityProfile(@Args('id', { type: () => ID }) memberId: string, @CurrentUser() user: Me): Promise<ApiCommunityProfileResponse> {
    return { success: true, message: 'تم جلب الملف', profile: await this.findProfile.execute(id(user), memberId) };
  }

  @Query(() => ApiCommunityFollowsResponse, { name: 'communityFollows', description: 'متابِعين عضو (followers) أو اللي بيتابعهم (following)' })
  async communityFollows(
    @Args('member', { type: () => ID }) member: string,
    @Args('kind', { type: () => String, description: 'followers · following' }) kind: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityFollowsResponse> {
    const result = await this.findFollows.execute(id(user), member, kind === 'following' ? 'following' : 'followers', page ?? 1);
    return { success: true, message: 'تم جلب القائمة', ...result };
  }

  @Query(() => ApiCommunityMemberAnswersResponse, { name: 'communityMemberAnswers', description: 'إجابات عضو المنشورة' })
  async communityMemberAnswers(
    @Args('member', { type: () => ID }) member: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityMemberAnswersResponse> {
    return { success: true, message: 'تم جلب الإجابات', ...(await this.findMemberAnswers.execute(id(user), member, page ?? 1)) };
  }

  @Query(() => ApiCommunityTopMembersResponse, { name: 'communityTopMembers', description: 'الأكثر مساعدة في آخر ٣٠ يومًا' })
  async communityTopMembers(@CurrentUser() user: Me): Promise<ApiCommunityTopMembersResponse> {
    return { success: true, message: 'تم جلب الأعضاء', items: await this.findTopMembers.execute(id(user)) };
  }

  @Mutation(() => ApiCommunityMemberFollowResponse, { name: 'followCommunityMember' })
  async followCommunityMember(
    @Args('member', { type: () => ID }) member: string,
    @Args('follow', { type: () => Boolean }) follow: boolean,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityMemberFollowResponse> {
    const result = await this.followMember.execute(id(user), member, follow);
    return { success: true, message: 'تم تحديث المتابعة', following: result.following, followers: result.followers };
  }

  @Query(() => ApiCommunityHomeResponse, { name: 'communityHome', description: 'مستواي وملفّي والأقسام والمثبّت' })
  async communityHome(@CurrentUser() user: Me): Promise<ApiCommunityHomeResponse> {
    return { success: true, message: 'تم جلب المجتمع', home: await this.findHome.execute(id(user)) };
  }

  @Query(() => ApiCommunityPostsResponse, { name: 'communityPosts', description: 'المنشورات الظاهرة بصفحات — قسم · وسم · ترتيب · بحث' })
  async communityPosts(
    @Args('input', { type: () => ApiCommunityPostsInput, nullable: true }) input: ApiCommunityPostsInput | null,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityPostsResponse> {
    const result = await this.findPosts.execute(id(user), input ?? {});
    return { success: true, message: 'تم جلب المنشورات', items: result.items, total: result.total, hasMore: result.hasMore };
  }

  @Query(() => ApiCommunityPostResponse, { name: 'communityPost', description: 'المنشور وأول صفحة إجابات بتعليقاتها وصوتي — بيسجّل المشاهدة' })
  async communityPost(@Args('id', { type: () => ID }) postId: string, @CurrentUser() user: Me): Promise<ApiCommunityPostResponse> {
    return { success: true, message: 'تم جلب المنشور', post: await this.findPost.execute(id(user), postId) };
  }

  @Query(() => ApiCommunityAnswersResponse, { name: 'communityAnswers', description: 'صفحات الإجابات بعد الأولى' })
  async communityAnswers(
    @Args('post', { type: () => ID }) post: string,
    @Args('page', { type: () => Int }) page: number,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityAnswersResponse> {
    return { success: true, message: 'تم جلب الإجابات', answers: await this.findAnswers.execute(id(user), post, page) };
  }

  @Query(() => ApiCommunityPostsResponse, { name: 'myCommunityPosts', description: 'منشوراتي بكل حالاتها' })
  async myCommunityPosts(@Args('page', { type: () => Int, nullable: true }) page: number | null, @CurrentUser() user: Me): Promise<ApiCommunityPostsResponse> {
    const result = await this.findMine.posts(id(user), page ?? 1);
    return { success: true, message: 'تم جلب منشوراتك', items: result.items, total: result.total, hasMore: result.hasMore };
  }

  @Query(() => ApiCommunityMyAnswersResponse, { name: 'myCommunityAnswers', description: 'إجاباتي بكل حالاتها' })
  async myCommunityAnswers(@Args('page', { type: () => Int, nullable: true }) page: number | null, @CurrentUser() user: Me): Promise<ApiCommunityMyAnswersResponse> {
    const result = await this.findMine.answers(id(user), page ?? 1);
    return { success: true, message: 'تم جلب إجاباتك', ...result };
  }

  @Query(() => ApiCommunitySimilarResponse, { name: 'similarCommunityPosts', description: 'أسئلة مشابهة للعنوان وهو بيتكتب' })
  async similarCommunityPosts(@Args('text', { type: () => String }) text: string, @CurrentUser() user: Me): Promise<ApiCommunitySimilarResponse> {
    return { success: true, message: 'تم جلب الأسئلة المشابهة', items: await this.findSimilar.execute(id(user), text) };
  }

  @Mutation(() => ApiCommunitySavedResponse, { name: 'saveCommunityPost', description: 'منشور جديد أو تعديل — المعلّق بيظهر بعد المراجعة' })
  async saveCommunityPost(@Args('input') input: ApiSaveCommunityPostInput, @CurrentUser() user: Me): Promise<ApiCommunitySavedResponse> {
    const post = await this.savePost.execute(id(user), { ...input, locale: requestLocale() ?? 'ar' });
    return { success: true, message: 'تم حفظ المنشور', _id: String(post._id), status: post.status, revisionState: post.revision?.state ?? null };
  }

  @Mutation(() => ApiCommunitySavedResponse, { name: 'saveCommunityAnswer', description: 'إجابة جديدة أو تعديل' })
  async saveCommunityAnswer(@Args('input') input: ApiSaveCommunityAnswerInput, @CurrentUser() user: Me): Promise<ApiCommunitySavedResponse> {
    const answer = await this.saveAnswer.execute(id(user), input);
    return { success: true, message: 'تم حفظ الإجابة', _id: String(answer._id), status: answer.status, revisionState: answer.revision?.state ?? null };
  }

  @Mutation(() => ApiCommunitySavedResponse, { name: 'saveCommunityComment', description: 'تعليق على إجابة' })
  async saveCommunityComment(@Args('input') input: ApiSaveCommunityCommentInput, @CurrentUser() user: Me): Promise<ApiCommunitySavedResponse> {
    const comment = await this.saveComment.execute(id(user), input);
    return { success: true, message: 'تم حفظ التعليق', _id: String(comment._id), status: comment.status, revisionState: null };
  }

  @Mutation(() => BaseResponse, { name: 'deleteCommunityContent', description: 'صاحب المحتوى بيمسحه — نهائي' })
  async deleteCommunityContent(@Args('input') input: ApiCommunityTargetInput, @CurrentUser() user: Me): Promise<BaseResponse> {
    await this.deleteContent.execute(id(user), input.type, input.id);
    return { success: true, message: 'تم الحذف' };
  }

  @Mutation(() => ApiCommunityVoteResponse, { name: 'voteCommunity', description: '1 · -1 · 0 — بيرجّع العدّاد بعد الحساب' })
  async voteCommunity(@Args('input') input: ApiVoteCommunityInput, @CurrentUser() user: Me): Promise<ApiCommunityVoteResponse> {
    return { success: true, message: 'تم التصويت', ...(await this.vote.execute(id(user), input)) };
  }

  @Mutation(() => ApiCommunityAcceptResponse, { name: 'acceptCommunityAnswer', description: 'صاحب السؤال بيختار الحلّ — `answer: null` بيشيله' })
  async acceptCommunityAnswer(
    @Args('post', { type: () => ID }) post: string,
    @Args('answer', { type: () => ID, nullable: true }) answer: string | null,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityAcceptResponse> {
    return { success: true, message: 'تم تحديث الإجابة المقبولة', acceptedAnswer: await this.accept.execute(id(user), { post, answer }) };
  }

  @Mutation(() => ApiCommunityFollowResponse, { name: 'followCommunityPost' })
  async followCommunityPost(
    @Args('post', { type: () => ID }) post: string,
    @Args('follow', { type: () => Boolean }) follow: boolean,
    @CurrentUser() user: Me,
  ): Promise<ApiCommunityFollowResponse> {
    return { success: true, message: 'تم تحديث المتابعة', following: await this.follow.execute(id(user), post, follow) };
  }

  @Mutation(() => BaseResponse, { name: 'reportCommunityContent', description: 'بلاغ واحد لكل عضو على كل عنصر' })
  async reportCommunityContent(@Args('input') input: ApiReportCommunityInput, @CurrentUser() user: Me): Promise<BaseResponse> {
    await this.report.execute(id(user), input);
    return { success: true, message: 'تم استلام البلاغ' };
  }

  @Mutation(() => BaseResponse, { name: 'appealCommunityRejection', description: 'طلب مراجعة مشاركة مرفوضة — مرّة واحدة' })
  async appealCommunityRejection(@Args('input') input: ApiCommunityTargetInput, @CurrentUser() user: Me): Promise<BaseResponse> {
    await this.appeal.execute(id(user), input.type, input.id);
    return { success: true, message: 'تم إرسال طلب المراجعة' };
  }

  @Mutation(() => BaseResponse, { name: 'saveCommunityProfile', description: 'اسم العرض والمنصّة المعروضة — حقل غايب = من غير تغيير' })
  async saveCommunityProfile(@Args('input') input: ApiSaveCommunityProfileInput, @CurrentUser() user: Me): Promise<BaseResponse> {
    await this.saveProfile.execute(id(user), {
      displayName: input.displayName === null ? undefined : input.displayName,
      showcasePlatform: input.showcasePlatform === null ? undefined : input.showcasePlatform,
      headline: input.headline === null ? undefined : input.headline,
      bio: input.bio === null ? undefined : input.bio,
      links: input.links === null ? undefined : input.links,
    });
    return { success: true, message: 'تم حفظ ملفّك' };
  }
}
