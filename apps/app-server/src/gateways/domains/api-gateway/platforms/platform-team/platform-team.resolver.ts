import { BadRequestException, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { MAX_PLATFORM_ROLES } from 'src/shared/constants';
import {
  CheckEntitlementService,
  ResolvePlatformBillingService,
} from 'src/domains/billing/entitlements/services';
import { FindPlatformMembersService } from 'src/domains/platforms/platform-permissions/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformRoleDocument } from 'src/domains/platforms/platform-roles/schemas/platform-role.schema';
import { PlatformInvitationDocument } from 'src/domains/platforms/platform-team/schemas/platform-invitation.schema';
import {
  DeleteTeamRoleService,
  FindTeamInvitationsService,
  FindTeamRolesService,
  InvitationRef,
  InviteTeamMemberService,
  ManageTeamMemberService,
  RespondTeamInvitationService,
  RevokeTeamInvitationService,
  SaveTeamRoleService,
} from 'src/domains/platforms/platform-team/services';
import {
  TeamActor,
  effectiveInvitationStatus,
  maskIdentifier,
} from 'src/domains/platforms/platform-team/utils/team-rules.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ConsumeLimit, CurrentPlatform, CurrentPlatformAccess, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import {
  ApiAcceptInvitationResponse,
  ApiInvitationRefInput,
  ApiInvitationView,
  ApiInvitationViewResponse,
  ApiInviteMemberInput,
  ApiInviteMemberResponse,
  ApiMyInvitationsResponse,
  ApiSaveTeamRoleInput,
  ApiTeamInvitation,
  ApiTeamInvitationsResponse,
  ApiTeamMembersResponse,
  ApiTeamRole,
  ApiTeamRoleResponse,
  ApiTeamRolesResponse,
} from './platform-team.models';
import {
  InvitationKind,
  PlatformAction,
  PlatformPermissionStatus,
  PlatformRoleKey,
} from '@academyos/enums';

const covers = (actor: TeamActor, actions: readonly string[]): boolean =>
  actor.isOwner || actions.every((action) => actor.actions.includes(action as PlatformAction));

@Resolver()
export class PlatformTeamResolver {
  constructor(
    private readonly findTeamRolesService: FindTeamRolesService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly checkEntitlementService: CheckEntitlementService,
    private readonly saveTeamRoleService: SaveTeamRoleService,
    private readonly deleteTeamRoleService: DeleteTeamRoleService,
    private readonly findPlatformMembersService: FindPlatformMembersService,
    private readonly manageTeamMemberService: ManageTeamMemberService,
    private readonly inviteTeamMemberService: InviteTeamMemberService,
    private readonly findTeamInvitationsService: FindTeamInvitationsService,
    private readonly revokeTeamInvitationService: RevokeTeamInvitationService,
    private readonly respondTeamInvitationService: RespondTeamInvitationService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_READ)
  @Query(() => ApiTeamRolesResponse, { name: 'teamRoles', description: 'أدوار المنصّة بعدد أعضاء كل دور' })
  async teamRoles(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTeamRolesResponse> {
    const actor = toActor(access, userId);
    const rows = await this.findTeamRolesService.execute(String(platform._id));
    return {
      success: true,
      message: 'تم جلب الأدوار',
      roles: rows.map((row) => toApiRole(row.role, row.members, actor)),
      maxRoles: MAX_PLATFORM_ROLES,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => ApiTeamRoleResponse, { name: 'saveTeamRole', description: 'إنشاء دور مخصّص أو تعديله' })
  async saveTeamRole(
    @Args('input') input: ApiSaveTeamRoleInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTeamRoleResponse> {
    const actor = toActor(access, userId);
    if (!input.role) {
      const billing = await this.resolvePlatformBillingService.execute(platform);
      await this.checkEntitlementService.assertLimit(String(platform._id), billing, 'custom_roles');
    }
    const role = await this.saveTeamRoleService.execute(String(platform._id), actor, input);
    return { success: true, message: input.role ? 'تم حفظ الدور' : 'تم إنشاء الدور', role: toApiRole(role, 0, actor) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteTeamRole', description: 'بيترفض لو فيه أعضاء أو دعوات على الدور' })
  async deleteTeamRole(
    @Args('role', { type: () => ID }) role: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.deleteTeamRoleService.execute(String(platform._id), toActor(access, userId), role);
    return { success: true, message: 'تم حذف الدور' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_READ)
  @Query(() => ApiTeamMembersResponse, { name: 'teamMembers', description: 'أعضاء الفريق المقبولين' })
  async teamMembers(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTeamMembersResponse> {
    const actor = toActor(access, userId);
    const page = await this.findPlatformMembersService.execute(String(platform._id), {
      status: PlatformPermissionStatus.ACCEPTED,
      limit: 200,
    });

    type Row = {
      _id: unknown;
      acceptedAt?: Date | null;
      createdAt?: Date;
      user: { _id: unknown; fullname?: string; email?: string | null; phone?: string | null } | null;
      role: { _id: unknown; key?: string | null; title?: string; actions?: string[] } | null;
    };

    const members = (page.data as unknown as Row[])
      .filter((row) => row.user && row.role)
      .map((row) => {
        const owner = row.role!.key === PlatformRoleKey.OWNER;
        const self = String(row.user!._id) === String(userId);
        return {
          _id: String(row._id),
          name: row.user!.fullname ?? '',
          email: row.user!.email ?? null,
          phone: row.user!.phone ?? null,
          roleId: String(row.role!._id),
          roleTitle: row.role!.title ?? '',
          owner,
          self,
          manageable: !owner && !self && covers(actor, row.role!.actions ?? []),
          joinedAt: row.acceptedAt ?? row.createdAt ?? null,
        };
      })
      .sort((a, b) => Number(b.owner) - Number(a.owner));

    return { success: true, message: 'تم جلب الأعضاء', members };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => BaseResponse, { name: 'changeTeamMemberRole', description: 'نقل عضو لدور تاني' })
  async changeTeamMemberRole(
    @Args('member', { type: () => ID }) member: string,
    @Args('role', { type: () => ID }) role: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageTeamMemberService.changeRole(String(platform._id), toActor(access, userId), member, role);
    return { success: true, message: 'تم تغيير الدور' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => BaseResponse, { name: 'removeTeamMember', description: 'إزالة عضو — وصوله بيتقفل من الطلب الجاي' })
  async removeTeamMember(
    @Args('member', { type: () => ID }) member: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageTeamMemberService.remove(String(platform._id), toActor(access, userId), member);
    return { success: true, message: 'تمت إزالة العضو' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('العضو بيخرج بنفسه')
  @Mutation(() => BaseResponse, { name: 'leavePlatform', description: 'العضو بيغادر المنصّة بنفسه' })
  async leavePlatform(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageTeamMemberService.leave(String(platform._id), String(userId));
    return { success: true, message: 'غادرت المنصّة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_READ)
  @Query(() => ApiTeamInvitationsResponse, { name: 'teamInvitations', description: 'الدعوات المعلّقة' })
  async teamInvitations(@CurrentPlatform() platform: PlatformDocument): Promise<ApiTeamInvitationsResponse> {
    const rows = await this.findTeamInvitationsService.execute(String(platform._id));
    return { success: true, message: 'تم جلب الدعوات', invitations: rows.map(toApiInvitation) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @ConsumeLimit('team_members')
  @Mutation(() => ApiInviteMemberResponse, { name: 'inviteTeamMember', description: 'دعوة ببريد أو تليفون' })
  async inviteTeamMember(
    @Args('input') input: ApiInviteMemberInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiInviteMemberResponse> {
    const result = await this.inviteTeamMemberService.execute(platform, toActor(access, userId), input);
    await result.invitation.populate([
      { path: 'role', select: 'title' },
      { path: 'invitedBy', select: 'fullname' },
    ]);
    return {
      success: true,
      message: result.emailed ? 'تم إرسال الدعوة بالبريد' : 'تم إنشاء الدعوة — يُرجى إرسال الرابط إلى المدعوّ',
      invitation: toApiInvitation(result.invitation),
      link: result.link,
      emailed: result.emailed,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => ApiInviteMemberResponse, {
    name: 'resendTeamInvitation',
    description: 'رابط جديد ومدّة جديدة — القديم بيبطل',
  })
  async resendTeamInvitation(
    @Args('invitation', { type: () => ID }) invitation: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiInviteMemberResponse> {
    const result = await this.inviteTeamMemberService.resend(platform, toActor(access, userId), invitation);
    await result.invitation.populate([
      { path: 'role', select: 'title' },
      { path: 'invitedBy', select: 'fullname' },
    ]);
    return {
      success: true,
      message: result.emailed ? 'أُعيد إرسال الدعوة بالبريد' : 'تم تجديد رابط الدعوة',
      invitation: toApiInvitation(result.invitation),
      link: result.link,
      emailed: result.emailed,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => BaseResponse, { name: 'revokeTeamInvitation', description: 'إلغاء دعوة معلّقة' })
  async revokeTeamInvitation(
    @Args('invitation', { type: () => ID }) invitation: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.revokeTeamInvitationService.execute(String(platform._id), invitation);
    return { success: true, message: 'تم إلغاء الدعوة' };
  }

  @Query(() => ApiInvitationViewResponse, { name: 'invitationPreview', description: 'الدعوة برمز رابطها' })
  async invitationPreview(@Args('token') token: string): Promise<ApiInvitationViewResponse> {
    const { invitation } = await this.respondTeamInvitationService.preview(token);
    return { success: true, message: 'تم جلب الدعوة', invitation: toApiView(invitation as never) };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiMyInvitationsResponse, { name: 'myInvitations', description: 'دعوات معلّقة على بريدي أو تليفوني الموثَّقين' })
  async myInvitations(@CurrentUser('_id') userId: string): Promise<ApiMyInvitationsResponse> {
    const rows = await this.findTeamInvitationsService.mine(String(userId));
    type Shown = { platform: { deleted?: boolean } | null; role: { deleted?: boolean } | null };
    return {
      success: true,
      message: 'تم جلب دعواتك',
      invitations: rows
        .filter((row) => {
          const shown = row as unknown as Shown;
          return shown.platform && !shown.platform.deleted && shown.role && !shown.role.deleted;
        })
        .map((row) => toApiView(row as never)),
    };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAcceptInvitationResponse, {
    name: 'acceptTeamInvitation',
    description: 'محتاج المعرّف المدعوّ موثَّقًا على الحساب — غير كده `IDENTIFIER_REQUIRED`',
  })
  async acceptTeamInvitation(
    @Args('input') input: ApiInvitationRefInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAcceptInvitationResponse> {
    const { platform, role } = await this.respondTeamInvitationService.accept(toRef(input), String(userId));
    return { success: true, message: `انضممت إلى فريق ${platform.name} بدور «${role.title}»`, platform: platform.subdomain };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => BaseResponse, { name: 'declineTeamInvitation', description: 'رفض دعوة' })
  async declineTeamInvitation(
    @Args('input') input: ApiInvitationRefInput,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.respondTeamInvitationService.decline(toRef(input), String(userId));
    return { success: true, message: 'تم رفض الدعوة' };
  }
}

export const toActor = (access: ResolvedPlatformAccess, userId: string): TeamActor => ({
  userId: String(userId),
  isOwner: access.isOwner,
  roleId: access.roleId,
  actions: access.actions,
});

function toRef(input: ApiInvitationRefInput): InvitationRef {
  if (input.token?.trim()) return { token: input.token.trim() };
  if (input.id?.trim()) return { id: input.id.trim() };
  throw new BadRequestException('يُرجى تحديد الدعوة');
}

function toApiRole(role: PlatformRoleDocument, members: number, actor: TeamActor): ApiTeamRole {
  const mine = String(role._id) === actor.roleId;
  const covered = covers(actor, role.actions);
  return {
    _id: String(role._id),
    title: role.title,
    description: role.description ?? '',
    actions: role.actions,
    system: role.system,
    members,
    editable: !role.system && !mine && covered,
    assignable: !role.system && covered,
  };
}

export function toApiInvitation(invitation: PlatformInvitationDocument): ApiTeamInvitation {
  const role = invitation.role as unknown as { _id?: unknown; title?: string };
  const inviter = invitation.invitedBy as unknown as { fullname?: string } | null;
  return {
    _id: String(invitation._id),
    channel: invitation.channel,
    identifier: invitation.identifier,
    roleId: String(role?._id ?? invitation.role),
    roleTitle: role?.title ?? '',
    invitedBy: inviter?.fullname ?? null,
    status: effectiveInvitationStatus(invitation),
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt ?? new Date(0),
    kind: invitation.kind ?? InvitationKind.LINK,
    instructor: invitation.courseScope?.instructor ? String(invitation.courseScope.instructor) : null,
  };
}

function toApiView(
  invitation: PlatformInvitationDocument & {
    platform: { name: string; subdomain: string; logo?: { fileUrl?: string } | null };
    role: { title: string; actions: PlatformAction[] };
    invitedBy: { fullname?: string } | null;
  },
): ApiInvitationView {
  return {
    _id: String(invitation._id),
    platformName: invitation.platform.name,
    platformSubdomain: invitation.platform.subdomain,
    platformLogo: invitation.platform.logo?.fileUrl ?? null,
    roleTitle: invitation.role.title,
    actions: invitation.role.actions ?? [],
    invitedBy: invitation.invitedBy?.fullname ?? null,
    channel: invitation.channel,
    maskedIdentifier: maskIdentifier(invitation.channel, invitation.identifier),
    status: effectiveInvitationStatus(invitation),
    expiresAt: invitation.expiresAt,
  };
}
