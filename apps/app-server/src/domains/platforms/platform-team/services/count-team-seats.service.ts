import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementMeters } from 'src/domains/billing/entitlements/services';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformInvitation, PlatformInvitationDocument } from '../schemas/platform-invitation.schema';
import { PlatformInvitationStatus, PlatformPermissionStatus } from '@academyos/enums';

@Injectable()
export class CountTeamSeatsService implements OnModuleInit {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(PlatformInvitation.name) private readonly invitationModel: Model<PlatformInvitationDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  onModuleInit(): void {
    this.meters.register('team_members', (platformId) => this.execute(platformId));
  }

  async execute(platformId: string): Promise<number> {
    const platform = new Types.ObjectId(platformId);
    const [members, invitations] = await Promise.all([
      this.permissionModel.countDocuments({
        platform,
        deleted: false,
        status: { $in: [PlatformPermissionStatus.PENDING, PlatformPermissionStatus.ACCEPTED] },
      }),
      this.invitationModel.countDocuments({ platform, status: PlatformInvitationStatus.PENDING }),
    ]);
    return Math.max(0, members - 1) + invitations;
  }
}
