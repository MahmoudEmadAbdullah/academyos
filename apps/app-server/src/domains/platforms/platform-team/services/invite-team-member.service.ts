import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { INVITATION_TTL_MS, TEAM_CODE_TTL_MS, MAX_PENDING_INVITATIONS } from 'src/shared/constants';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformRole, PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import {
  TeamActor,
  assertCanGrant,
  hashInvitationToken,
  newInvitationToken,
  newTeamCode,
  normalizeIdentifier,
} from '../utils/team-rules.util';

export interface CourseScopeInput {
  instructor: Types.ObjectId | null;
  courses: Types.ObjectId[];
}
import { SendTeamInviteEmailService } from './send-team-invite-email.service';
import {
  InvitationChannel,
  InvitationKind,
  PlatformInvitationStatus,
  PlatformPermissionStatus,
} from '@academyos/enums';

export interface InviteResult {
  invitation: PlatformInvitationDocument;
  link: string;
  emailed: boolean;
}

@Injectable()
export class InviteTeamMemberService {
  private readonly dashboardOrigin: string;

  constructor(
    config: ConfigService,
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
    private readonly sendTeamInviteEmailService: SendTeamInviteEmailService,
  ) {
    this.dashboardOrigin = (config.get<string>('dashboardOrigin') ?? '').replace(/\/+$/, '');
  }

  async execute(
    platform: PlatformDocument,
    actor: TeamActor,
    input: { identifier: string; role: string },
  ): Promise<InviteResult> {
    const { channel, identifier, role } = await this.prepare(platform._id as Types.ObjectId, actor, input);

    const token = newInvitationToken();
    const invitation = await this.invitationModel.create({
      platform: platform._id,
      role: role._id,
      channel,
      identifier,
      tokenHash: hashInvitationToken(token),
      invitedBy: new Types.ObjectId(actor.userId),
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    });

    return this.deliver(platform, actor.userId, invitation, role, token);
  }

  async withCode(
    platform: PlatformDocument,
    actor: TeamActor,
    input: { identifier: string; role: string; courseScope: CourseScopeInput | null },
  ): Promise<{ invitation: PlatformInvitationDocument; code: string }> {
    const { channel, identifier, role } = await this.prepare(platform._id as Types.ObjectId, actor, input);

    const code = newTeamCode();
    const invitation = await this.invitationModel.create({
      platform: platform._id,
      role: role._id,
      channel,
      identifier,
      kind: InvitationKind.CODE,
      courseScope: input.courseScope,
      tokenHash: hashInvitationToken(code),
      invitedBy: new Types.ObjectId(actor.userId),
      expiresAt: new Date(Date.now() + TEAM_CODE_TTL_MS),
    });
    return { invitation, code };
  }

  async renewCode(
    platform: PlatformDocument,
    actor: TeamActor,
    invitationId: string,
  ): Promise<{ invitation: PlatformInvitationDocument; code: string }> {
    const invitation = Types.ObjectId.isValid(invitationId)
      ? await this.invitationModel.findOne({
          _id: new Types.ObjectId(invitationId),
          platform: platform._id,
          kind: InvitationKind.CODE,
          status: PlatformInvitationStatus.PENDING,
        })
      : null;
    if (!invitation) throw new NotFoundException('الدعوة غير موجودة');
    await this.grantableRole(platform._id as Types.ObjectId, actor, String(invitation.role));

    const code = newTeamCode();
    invitation.tokenHash = hashInvitationToken(code);
    invitation.expiresAt = new Date(Date.now() + TEAM_CODE_TTL_MS);
    await invitation.save();
    return { invitation, code };
  }

  private async prepare(
    platformId: Types.ObjectId,
    actor: TeamActor,
    input: { identifier: string; role: string },
  ): Promise<{ channel: InvitationChannel; identifier: string; role: PlatformRoleDocument }> {
    const { channel, identifier } = normalizeIdentifier(input.identifier);
    const role = await this.grantableRole(platformId, actor, input.role);

    const holder = await this.connection
      .model('User')
      .findOne({
        deleted: false,
        ...(channel === InvitationChannel.EMAIL
          ? { email: identifier, emailVerified: true }
          : { phone: identifier, phoneVerified: true }),
      })
      .select('_id')
      .lean<{ _id: Types.ObjectId } | null>();

    if (holder) {
      const member = await this.permissionModel.exists({
        platform: platformId,
        user: holder._id,
        status: PlatformPermissionStatus.ACCEPTED,
        deleted: false,
      });
      if (member) throw new ConflictException({ code: 'ALREADY_MEMBER', message: 'هذا الشخص عضو في الفريق بالفعل' });
    }

    const now = new Date();
    const open = await this.invitationModel.find({ platform: platformId, status: PlatformInvitationStatus.PENDING });

    const same = open.find((row) => row.identifier === identifier);
    if (same && same.expiresAt > now) {
      throw new ConflictException({
        code: 'ALREADY_INVITED',
        message: 'توجد دعوة معلّقة لهذا الشخص — يمكنك إعادة إرسالها من قائمة الدعوات',
      });
    }
    if (open.filter((row) => row.expiresAt > now).length >= MAX_PENDING_INVITATIONS) {
      throw new BadRequestException(`الحدّ الأقصى ${MAX_PENDING_INVITATIONS} دعوة معلّقة — يُرجى إلغاء بعضها أولًا`);
    }
    if (same) {
      same.status = PlatformInvitationStatus.EXPIRED;
      await same.save();
    }
    return { channel, identifier, role };
  }

  async resend(platform: PlatformDocument, actor: TeamActor, invitationId: string): Promise<InviteResult> {
    const invitation = Types.ObjectId.isValid(invitationId)
      ? await this.invitationModel.findOne({
          _id: new Types.ObjectId(invitationId),
          platform: platform._id,
          kind: { $ne: InvitationKind.CODE },
          status: PlatformInvitationStatus.PENDING,
        })
      : null;
    if (!invitation) throw new NotFoundException('الدعوة غير موجودة');

    const role = await this.grantableRole(platform._id as Types.ObjectId, actor, String(invitation.role));

    const token = newInvitationToken();
    invitation.tokenHash = hashInvitationToken(token);
    invitation.expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
    await invitation.save();

    return this.deliver(platform, actor.userId, invitation, role, token);
  }

  private async grantableRole(platform: Types.ObjectId, actor: TeamActor, roleId: string): Promise<PlatformRoleDocument> {
    const role = Types.ObjectId.isValid(roleId)
      ? await this.roleModel.findOne({ _id: new Types.ObjectId(roleId), platform, system: false, deleted: false })
      : null;
    if (!role) throw new NotFoundException('الدور غير موجود');
    assertCanGrant(actor, role.actions);
    return role;
  }

  private async deliver(
    platform: PlatformDocument,
    inviterId: string,
    invitation: PlatformInvitationDocument,
    role: PlatformRoleDocument,
    token: string,
  ): Promise<InviteResult> {
    const link = `${this.dashboardOrigin}/invite/${token}`;
    const emailed = invitation.channel === InvitationChannel.EMAIL;

    if (emailed) {
      const inviter = await this.connection
        .model('User')
        .findById(inviterId)
        .select('fullname')
        .lean<{ fullname?: string } | null>();

      void this.sendTeamInviteEmailService.execute({
        to: invitation.identifier,
        platformName: platform.name,
        logoUrl: (platform.get('logo') as { fileUrl?: string } | null)?.fileUrl ?? null,
        roleTitle: role.title,
        inviterName: inviter?.fullname ?? platform.name,
        link,
      });
    }

    return { invitation, link, emailed };
  }
}
