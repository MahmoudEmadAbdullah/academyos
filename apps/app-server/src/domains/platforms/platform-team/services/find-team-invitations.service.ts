import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import { PlatformInvitationStatus } from '@academyos/enums';

export async function verifiedIdentifiers(connection: Connection, userId: string): Promise<string[]> {
  const user = await connection
    .model('User')
    .findOne({ _id: new Types.ObjectId(userId), deleted: false })
    .select('email phone emailVerified phoneVerified')
    .lean<{ email?: string | null; phone?: string | null; emailVerified?: boolean; phoneVerified?: boolean } | null>();

  return [user?.emailVerified ? user.email : null, user?.phoneVerified ? user.phone : null].filter(
    (value): value is string => Boolean(value),
  );
}

@Injectable()
export class FindTeamInvitationsService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
  ) {}

  execute(platformId: string): Promise<PlatformInvitationDocument[]> {
    return this.invitationModel
      .find({ platform: new Types.ObjectId(platformId), status: PlatformInvitationStatus.PENDING })
      .sort({ createdAt: -1 })
      .populate({ path: 'role', select: 'title actions actionsVersion' })
      .populate({ path: 'invitedBy', select: 'fullname' })
      .exec();
  }

  async mine(userId: string): Promise<PlatformInvitationDocument[]> {
    const identifiers = await verifiedIdentifiers(this.connection, userId);
    if (!identifiers.length) return [];

    return this.invitationModel
      .find({
        identifier: { $in: identifiers },
        status: PlatformInvitationStatus.PENDING,
        expiresAt: { $gt: new Date() },
      })
      .sort({ createdAt: -1 })
      .populate({ path: 'platform', select: 'name subdomain logo deleted', populate: { path: 'logo', select: 'path' } })
      .populate({ path: 'role', select: 'title actions actionsVersion deleted' })
      .populate({ path: 'invitedBy', select: 'fullname' })
      .exec();
  }
}
