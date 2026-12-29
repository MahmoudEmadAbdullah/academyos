import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  BanCommunityMemberService,
  FindCommunityAdminContentService,
  FindCommunityLogService,
  FindCommunityMembersService,
  FindCommunityQueueService,
  GetCommunityOverviewService,
  ManageCommunityTaxonomyService,
  ModerateCommunityAdminService,
  SetCommunityAnswerOfficialService,
  UpdateCommunityPostAdminService,
} from 'src/domains/community/admin-community/services';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  AdminBanCommunityMemberInput,
  AdminCommunityContentInput,
  AdminCommunityContentResponse,
  AdminCommunityLogResponse,
  AdminCommunityMembersResponse,
  AdminCommunityOverviewResponse,
  AdminCommunityQueueInput,
  AdminCommunityQueueResponse,
  AdminCommunityTaxonomyResponse,
  AdminModerateCommunityInput,
  AdminSaveCommunityCategoryInput,
  AdminSaveCommunityTagInput,
  AdminUpdateCommunityPostInput,
} from './community.models';
import { AdminScope } from '@academyos/enums';

type Admin = { _id: unknown };

@Resolver()
export class AdminCommunityResolver {
  constructor(
    private readonly overviewService: GetCommunityOverviewService,
    private readonly queueService: FindCommunityQueueService,
    private readonly contentService: FindCommunityAdminContentService,
    private readonly membersService: FindCommunityMembersService,
    private readonly taxonomyService: ManageCommunityTaxonomyService,
    private readonly logService: FindCommunityLogService,
    private readonly moderateService: ModerateCommunityAdminService,
    private readonly updatePostService: UpdateCommunityPostAdminService,
    private readonly officialService: SetCommunityAnswerOfficialService,
    private readonly banService: BanCommunityMemberService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityOverviewResponse, { name: 'communityOverview', description: 'أرقام المجتمع لآخر ٣٠ يومًا — من غير حسابات الفريق افتراضيًّا' })
  async communityOverview(@Args('includeInternal', { type: () => Boolean, nullable: true }) includeInternal: boolean | null): Promise<AdminCommunityOverviewResponse> {
    return { success: true, message: 'تم جلب الأرقام', overview: await this.overviewService.execute({ includeInternal }) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityQueueResponse, { name: 'communityQueue', description: 'كل اللي محتاج قرار بشري بالأولوية' })
  async communityQueue(@Args('input', { type: () => AdminCommunityQueueInput, nullable: true }) input: AdminCommunityQueueInput | null): Promise<AdminCommunityQueueResponse> {
    return { success: true, message: 'تم جلب الطابور', ...(await this.queueService.execute(input ?? {})) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityContentResponse, { name: 'communityContent', description: 'المحتوى بكل حالاته بفلاتر' })
  async communityContent(@Args('input') input: AdminCommunityContentInput): Promise<AdminCommunityContentResponse> {
    return { success: true, message: 'تم جلب المحتوى', ...(await this.contentService.execute(input)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityMembersResponse, { name: 'communityMembers', description: 'المحظورين، أو عضو بمعرّفه الكامل (بريد أو تليفون)' })
  async communityMembers(@Args('identifier', { type: () => String, nullable: true }) identifier: string | null): Promise<AdminCommunityMembersResponse> {
    return { success: true, message: 'تم جلب الأعضاء', members: await this.membersService.execute({ identifier }) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityTaxonomyResponse, { name: 'communityTaxonomy', description: 'الأقسام والوسوم (المخفي كمان) بعدد المنشورات' })
  async communityTaxonomy(): Promise<AdminCommunityTaxonomyResponse> {
    return { success: true, message: 'تم جلب الأقسام والوسوم', ...(await this.taxonomyService.list()) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_READ)
  @Query(() => AdminCommunityLogResponse, { name: 'communityLog', description: 'تاريخ قرارات عنصر أو عضو' })
  async communityLog(
    @Args('target', { type: () => ID, nullable: true }) target: string | null,
    @Args('member', { type: () => ID, nullable: true }) member: string | null,
  ): Promise<AdminCommunityLogResponse> {
    return { success: true, message: 'تم جلب السجلّ', entries: await this.logService.execute({ target, member }) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'moderateCommunityContent', description: 'موافقة · رفض بسبب · إخفاء · إرجاع — للمحتوى أو تعديله المستنّي' })
  async moderateCommunityContent(@Args('input') input: AdminModerateCommunityInput, @CurrentUser() admin: Admin): Promise<BaseResponse> {
    await this.moderateService.execute(input, String(admin._id));
    return { success: true, message: 'تم تنفيذ القرار' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'updateCommunityPost', description: 'تثبيت · قفل · نقل · حالة طلب الميزة' })
  async updateCommunityPost(@Args('input') input: AdminUpdateCommunityPostInput, @CurrentUser() admin: Admin): Promise<BaseResponse> {
    await this.updatePostService.execute(input, String(admin._id));
    return { success: true, message: 'تم تحديث المنشور' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'setCommunityAnswerOfficial', description: 'إجابة «معتمدة من فريق أكاديمي أو إس»' })
  async setCommunityAnswerOfficial(
    @Args('id', { type: () => ID }) id: string,
    @Args('official', { type: () => Boolean }) official: boolean,
    @CurrentUser() admin: Admin,
  ): Promise<BaseResponse> {
    await this.officialService.execute(id, official, String(admin._id));
    return { success: true, message: 'تم تحديث الإجابة' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'banCommunityMember', description: 'حظر من المشاركة بسبب ومدّة — القراءة فاضلة' })
  async banCommunityMember(@Args('input') input: AdminBanCommunityMemberInput, @CurrentUser() admin: Admin): Promise<BaseResponse> {
    await this.banService.execute(input, String(admin._id));
    return { success: true, message: 'تم حظر العضو' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'unbanCommunityMember' })
  async unbanCommunityMember(@Args('member', { type: () => ID }) member: string, @CurrentUser() admin: Admin): Promise<BaseResponse> {
    await this.banService.lift(member, String(admin._id));
    return { success: true, message: 'تم رفع الحظر' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'saveCommunityCategory', description: 'إنشاء قسم أو تعديله — المفتاح مابيتغيّرش، ومفيش حذف (إخفاء)' })
  async saveCommunityCategory(@Args('input') input: AdminSaveCommunityCategoryInput): Promise<BaseResponse> {
    await this.taxonomyService.saveCategory(input);
    return { success: true, message: 'تم حفظ القسم' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'saveCommunityTag' })
  async saveCommunityTag(@Args('input') input: AdminSaveCommunityTagInput): Promise<BaseResponse> {
    await this.taxonomyService.saveTag(input);
    return { success: true, message: 'تم حفظ الوسم' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.COMMUNITY_WRITE)
  @Mutation(() => BaseResponse, { name: 'mergeCommunityTag', description: 'دمج وسم في تاني — المنشورات بتاخد الجديد' })
  async mergeCommunityTag(@Args('from', { type: () => String }) from: string, @Args('into', { type: () => String }) into: string): Promise<BaseResponse> {
    await this.taxonomyService.mergeTag(from, into);
    return { success: true, message: 'تم دمج الوسم' };
  }
}
