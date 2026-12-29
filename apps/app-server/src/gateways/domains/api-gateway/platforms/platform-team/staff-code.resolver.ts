import { ConflictException, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { Response } from 'express';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { Types } from 'mongoose';
import { hashPassword } from 'src/shared/utils/password.util';
import { IssueUserSessionService } from 'src/domains/users/auth/services';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { CreateUserService } from 'src/domains/users/users/services';
import { FindCountryByCodeService } from 'src/domains/metadata/countries/services';
import { LinkTeacherInstructorService } from 'src/domains/courses/instructors/services';
import type { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  InviteTeamMemberService,
  RespondTeamInvitationService,
} from 'src/domains/platforms/platform-team/services';
import type { LoadedInvitation } from 'src/domains/platforms/platform-team/services/respond-team-invitation.service';
import { normalizeIdentifier } from 'src/domains/platforms/platform-team/utils/team-rules.util';
import {
  AuthCtx,
  ConsumeLimit,
  CurrentPlatform,
  CurrentPlatformAccess,
  CurrentUser,
  GqlRes,
  RequirePlatformAction,
} from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { TokenTransportService } from '../../users/auth/services/token-transport.service';
import { ApiAuthResponse } from '../../users/auth/models';
import {
  ApiAcceptInvitationResponse,
  ApiActivateStaffCodeInput,
  ApiAddTeacherInput,
  ApiStaffCodeInput,
  ApiTeacherCodeResponse,
} from './platform-team.models';
import { toActor, toApiInvitation } from './platform-team.resolver';
import { InvitationChannel, PlatformAction } from '@academyos/enums';

@Resolver()
export class StaffCodeResolver {
  constructor(
    private readonly inviteTeamMemberService: InviteTeamMemberService,
    private readonly respondTeamInvitationService: RespondTeamInvitationService,
    private readonly linkTeacherInstructorService: LinkTeacherInstructorService,
    private readonly createUserService: CreateUserService,
    private readonly findCountryByCodeService: FindCountryByCodeService,
    private readonly issueUserSessionService: IssueUserSessionService,
    private readonly tokenTransport: TokenTransportService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @ConsumeLimit('team_members')
  @Mutation(() => ApiTeacherCodeResponse, {
    name: 'addTeacher',
    description: 'مدرّس مقيّد بكورساته بكود تفعيل — الكود بيرجع مرّة واحدة',
  })
  async addTeacher(
    @Args('input') input: ApiAddTeacherInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTeacherCodeResponse> {
    const platformId = String(platform._id);
    normalizeIdentifier(input.identifier);
    const instructor = await this.linkTeacherInstructorService.ensure(platformId, { instructor: input.instructor, name: input.name });
    if (input.courses?.length) await this.linkTeacherInstructorService.assign(platformId, instructor._id as Types.ObjectId, input.courses);

    const { invitation, code } = await this.inviteTeamMemberService.withCode(platform, toActor(access, userId), {
      identifier: input.identifier,
      role: input.role,
      courseScope: { instructor: instructor._id as Types.ObjectId, courses: [] },
    });
    await invitation.populate([{ path: 'role', select: 'title' }, { path: 'invitedBy', select: 'fullname' }]);
    return {
      success: true,
      message: 'تم إنشاء كود التفعيل — يُرجى إرساله إلى المدرّس مع رقم هاتفه',
      invitation: toApiInvitation(invitation),
      code,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_MEMBERS_WRITE)
  @Mutation(() => ApiTeacherCodeResponse, { name: 'renewTeacherCode', description: 'كود جديد ومدّة جديدة — القديم بيبطل' })
  async renewTeacherCode(
    @Args('invitation', { type: () => ID }) invitationId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTeacherCodeResponse> {
    const { invitation, code } = await this.inviteTeamMemberService.renewCode(platform, toActor(access, userId), invitationId);
    await invitation.populate([{ path: 'role', select: 'title' }, { path: 'invitedBy', select: 'fullname' }]);
    return { success: true, message: 'تم تجديد كود التفعيل', invitation: toApiInvitation(invitation), code };
  }

  @Mutation(() => ApiAuthResponse, { name: 'activateStaffCode', description: 'حساب مدرّس جديد بكود الإدارة ورقمه' })
  async activateStaffCode(
    @Args('input') input: ApiActivateStaffCodeInput,
    @AuthCtx() auth: AuthContext,
    @GqlRes() res: Response,
  ): Promise<ApiAuthResponse> {
    const invitation = await this.respondTeamInvitationService.findCode(input.code, input.identifier);

    if (await this.respondTeamInvitationService.holderOf(invitation.identifier)) {
      throw new ConflictException({
        code: 'STAFF_ACCOUNT_EXISTS',
        message: 'لديك حساب بهذا الرقم بالفعل. يُرجى تسجيل الدخول بكلمة المرور ثم إدخال الكود.',
      });
    }

    const phone = invitation.channel === InvitationChannel.PHONE ? invitation.identifier : null;
    const country = phone ? await this.countryOf(phone) : null;
    const user = await this.createUserService.execute({
      fullname: input.fullname.trim(),
      password: await hashPassword(input.password),
      gender: input.gender,
      dateOfBirth: input.dateOfBirth,
      phone,
      phoneVerified: false,
      country,
      email: phone ? null : invitation.identifier,
      emailVerified: false,
      fcmToken: null,
      utm: null,
      register_source: 'staff_code',
    });

    const { platform } = await this.claim(invitation, String(user._id));
    const { tokens, session } = await this.issueUserSessionService.execute(user, input.context, auth);
    return {
      success: true,
      message: `مرحبًا بك في فريق ${platform.name}`,
      user: user as never,
      tokens: this.tokenTransport.deliver(tokens, res),
      session,
    };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAcceptInvitationResponse, { name: 'acceptStaffCode', description: 'قبول كود الإدارة بحساب موجود' })
  async acceptStaffCode(
    @Args('input') input: ApiStaffCodeInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAcceptInvitationResponse> {
    const invitation = await this.respondTeamInvitationService.findCode(input.code, input.identifier);
    const { platform, role } = await this.claim(invitation, String(userId));
    return { success: true, message: `انضممت إلى فريق ${platform.name} بدور «${role.title}»`, platform: platform.subdomain };
  }

  private async claim(invitation: LoadedInvitation, userId: string) {
    const result = await this.respondTeamInvitationService.acceptCode(invitation, userId);
    const instructor = invitation.courseScope?.instructor;
    if (instructor) await this.linkTeacherInstructorService.link(String(invitation.platform._id), instructor, userId);
    return result;
  }

  private async countryOf(phone: string): Promise<string | null> {
    const code = parsePhoneNumberFromString(phone)?.country;
    if (!code) return null;
    const country = await this.findCountryByCodeService.execute(code).catch(() => null);
    return country ? String(country._id) : null;
  }
}
