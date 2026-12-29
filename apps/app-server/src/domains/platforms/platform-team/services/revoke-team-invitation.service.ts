import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import { PlatformInvitationStatus } from '@academyos/enums';

@Injectable()
export class RevokeTeamInvitationService {
  constructor(
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
  ) {}

  async execute(platformId: string, invitationId: string): Promise<void> {
    const invitation = Types.ObjectId.isValid(invitationId)
      ? await this.invitationModel.findOneAndUpdate(
          {
            _id: new Types.ObjectId(invitationId),
            platform: new Types.ObjectId(platformId),
            status: PlatformInvitationStatus.PENDING,
          },
          { $set: { status: PlatformInvitationStatus.REVOKED } },
        )
      : null;
    if (!invitation) throw new NotFoundException('الدعوة غير موجودة');
  }
}
