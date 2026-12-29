import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { TEAM_CODE_MAX_FAILURES } from 'src/shared/constants';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { PlatformDocument } from '../../platforms/schemas/platform.schema';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import { TeamCodeAttempt, TeamCodeAttemptDocument } from '../schemas/team-code-attempt.schema';
import {
  effectiveInvitationStatus,
  hashInvitationToken,
  maskIdentifier,
  normalizeIdentifier,
  normalizeTeamCode,
} from '../utils/team-rules.util';
import { verifiedIdentifiers } from './find-team-invitations.service';
import {
  InvitationChannel,
  InvitationKind,
  PlatformInvitationStatus,
  PlatformPermissionStatus,
} from '@academyos/enums';

export type LoadedInvitation = PlatformInvitationDocument & {
  platform: PlatformDocument;
  role: PlatformRoleDocument;
  invitedBy: { fullname?: string } | null;
};

export interface InvitationPreview {
  invitation: LoadedInvitation;
  status: PlatformInvitationStatus;
  maskedIdentifier: string;
}

export type InvitationRef = { token: string } | { id: string };

@Injectable()
export class RespondTeamInvitationService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(TeamCodeAttempt.name) private readonly attemptModel: Model<TeamCodeAttemptDocument>,
  ) {}

  async preview(token: string): Promise<InvitationPreview> {
    const invitation = await this.load({ token });
    return {
      invitation,
      status: effectiveInvitationStatus(invitation),
      maskedIdentifier: maskIdentifier(invitation.channel, invitation.identifier),
    };
  }

  async accept(ref: InvitationRef, userId: string): Promise<{ platform: PlatformDocument; role: PlatformRoleDocument }> {
    const invitation = await this.load(ref);
    this.assertOpen(invitation);
    await this.assertInvitee(invitation, userId);
    return this.claim(invitation, userId);
  }

  async findCode(rawCode: string, rawIdentifier: string): Promise<LoadedInvitation> {
    const { identifier } = normalizeIdentifier(rawIdentifier);
    const since = new Date(Date.now() - 60 * 60 * 1000);
    if ((await this.attemptModel.countDocuments({ identifier, createdAt: { $gte: since } })) >= TEAM_CODE_MAX_FAILURES) {
      throw new BadRequestException({
        code: 'TEAM_CODE_LOCKED',
        message: 'تجاوزت عدد المحاولات المسموح به — يُرجى المحاولة بعد ساعة',
      });
    }

    const code = normalizeTeamCode(rawCode);
    const invitation = code
      ? await this.load({ token: code }).catch(() => null)
      : null;
    if (!invitation || invitation.kind !== InvitationKind.CODE || invitation.identifier !== identifier) {
      await this.attemptModel.create({ identifier });
      throw new NotFoundException({ code: 'INVITATION_NOT_FOUND', message: 'كود التفعيل أو رقم الهاتف غير صحيح' });
    }
    this.assertOpen(invitation);
    return invitation;
  }

  async holderOf(identifier: string): Promise<Types.ObjectId | null> {
    const row = await this.connection
      .model('User')
      .findOne({ deleted: false, $or: [{ phone: identifier }, { email: identifier }] })
      .select('_id')
      .lean<{ _id: Types.ObjectId } | null>();
    return row?._id ?? null;
  }

  async acceptCode(invitation: LoadedInvitation, userId: string): Promise<{ platform: PlatformDocument; role: PlatformRoleDocument }> {
    const holder = await this.holderOf(invitation.identifier);
    if (!holder || String(holder) !== String(userId)) {
      throw new ForbiddenException({
        code: 'IDENTIFIER_REQUIRED',
        message: `هذا الكود مخصّص للرقم ${maskIdentifier(invitation.channel, invitation.identifier)}. يُرجى الدخول بالحساب المسجّل به.`,
      });
    }
    return this.claim(invitation, userId);
  }

  private async claim(invitation: LoadedInvitation, userId: string): Promise<{ platform: PlatformDocument; role: PlatformRoleDocument }> {
    if (invitation.role.deleted) {
      throw new BadRequestException({ code: 'INVITATION_ROLE_GONE', message: 'الدور المرتبط بهذه الدعوة لم يعد موجودًا — يُرجى طلب دعوة جديدة' });
    }

    const claimed = await this.invitationModel.findOneAndUpdate(
      { _id: invitation._id, status: PlatformInvitationStatus.PENDING },
      { $set: { status: PlatformInvitationStatus.ACCEPTED, acceptedBy: new Types.ObjectId(userId) } },
    );
    if (!claimed) throw new BadRequestException({ code: 'INVITATION_USED', message: 'سبق الردّ على هذه الدعوة' });

    const platform = invitation.platform._id as Types.ObjectId;
    const user = new Types.ObjectId(userId);
    const existing = await this.permissionModel.findOne({ platform, user, deleted: false });

    if (!existing) {
      await this.permissionModel.create({
        platform,
        user,
        role: invitation.role._id,
        status: PlatformPermissionStatus.ACCEPTED,
        invitedBy: (invitation.invitedBy as { _id?: Types.ObjectId } | null)?._id ?? null,
        acceptedAt: new Date(),
        courseScope: invitation.courseScope ?? null,
      });
    } else if (existing.status !== PlatformPermissionStatus.ACCEPTED) {
      existing.role = invitation.role._id as never;
      existing.courseScope = invitation.courseScope ?? null;
      existing.status = PlatformPermissionStatus.ACCEPTED;
      existing.acceptedAt = new Date();
      await existing.save();
    }

    return { platform: invitation.platform, role: invitation.role };
  }

  async decline(ref: InvitationRef, userId: string): Promise<void> {
    const invitation = await this.load(ref);
    this.assertOpen(invitation);
    await this.assertInvitee(invitation, userId);

    await this.invitationModel.updateOne(
      { _id: invitation._id, status: PlatformInvitationStatus.PENDING },
      { $set: { status: PlatformInvitationStatus.DECLINED } },
    );
  }

  private async load(ref: InvitationRef): Promise<LoadedInvitation> {
    const query =
      'token' in ref
        ? { tokenHash: hashInvitationToken(ref.token) }
        : Types.ObjectId.isValid(ref.id)
          ? { _id: new Types.ObjectId(ref.id) }
          : null;

    const invitation = query
      ? ((await this.invitationModel
          .findOne(query)
          .populate({ path: 'platform', select: 'name subdomain logo deleted', populate: { path: 'logo', select: 'path' } })
          .populate({ path: 'role', select: 'title description actions actionsVersion deleted' })
          .populate({ path: 'invitedBy', select: 'fullname' })) as LoadedInvitation | null)
      : null;

    if (!invitation || !invitation.platform || invitation.platform.deleted) {
      throw new NotFoundException({ code: 'INVITATION_NOT_FOUND', message: 'هذه الدعوة غير موجودة أو لم تعد صالحة' });
    }
    return invitation;
  }

  private assertOpen(invitation: LoadedInvitation): void {
    const status = effectiveInvitationStatus(invitation);
    if (status === PlatformInvitationStatus.PENDING) return;

    throw new BadRequestException(
      status === PlatformInvitationStatus.EXPIRED
        ? { code: 'INVITATION_EXPIRED', message: 'انتهت صلاحية هذه الدعوة — يُرجى طلب دعوة جديدة' }
        : status === PlatformInvitationStatus.REVOKED
          ? { code: 'INVITATION_REVOKED', message: 'أُلغيت هذه الدعوة' }
          : { code: 'INVITATION_USED', message: 'سبق الردّ على هذه الدعوة' },
    );
  }

  private async assertInvitee(invitation: LoadedInvitation, userId: string): Promise<void> {
    const mine = await verifiedIdentifiers(this.connection, userId);
    if (mine.includes(invitation.identifier)) return;

    const masked = maskIdentifier(invitation.channel, invitation.identifier);
    throw new ForbiddenException({
      code: 'IDENTIFIER_REQUIRED',
      message:
        invitation.channel === InvitationChannel.EMAIL
          ? `هذه الدعوة موجّهة إلى البريد ${masked}. يُرجى إضافته إلى حسابك وتوثيقه لقبولها.`
          : `هذه الدعوة موجّهة إلى الرقم ${masked}. يُرجى إضافته إلى حسابك وتوثيقه لقبولها.`,
    });
  }
}
