import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services/platform-entitlements.service';
import { PlatformPermission, PlatformPermissionDocument } from 'src/domains/platforms/platform-permissions/schemas/platform-permission.schema';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { User, UserDocument } from 'src/domains/users/users/schemas/user.schema';
import { type CommunityAccessLevel } from 'src/shared/constants';
import { PlatformAction, PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

export interface CommunityAccess {
  level: CommunityAccessLevel;
  staff: boolean;
  joinedAt: Date | null;
  subscriptionActive: boolean;
}

const RANK: Record<CommunityAccessLevel, number> = { none: 0, read: 1, write: 2 };

@Injectable()
export class ResolveCommunityAccessService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
  ) {}

  async execute(userId: string): Promise<CommunityAccess> {
    const user = await this.userModel.findById(new Types.ObjectId(userId)).select('internal adminRole createdAt blocked deleted').lean();
    if (!user || user.deleted || user.blocked) return { level: 'none', staff: false, joinedAt: null, subscriptionActive: false };

    const joinedAt = user.createdAt ?? null;
    if (user.internal || user.adminRole) return { level: 'write', staff: true, joinedAt, subscriptionActive: true };

    const rows = await this.permissionModel
      .find({ user: user._id, status: PlatformPermissionStatus.ACCEPTED, deleted: false })
      .select('role platform')
      .populate<{ role: { key: string | null; actions: PlatformAction[]; deleted: boolean } | null }>({ path: 'role', select: 'key actions actionsVersion deleted' });

    let level: CommunityAccessLevel = 'none';
    const writable: Types.ObjectId[] = [];
    for (const { role, platform } of rows) {
      if (!role || role.deleted) continue;
      const granted: CommunityAccessLevel =
        role.key === PlatformRoleKey.OWNER || role.actions.includes(PlatformAction.PLATFORM_COMMUNITY_WRITE)
          ? 'write'
          : role.actions.includes(PlatformAction.PLATFORM_COMMUNITY_READ)
            ? 'read'
            : 'none';
      if (RANK[granted] > RANK[level]) level = granted;
      if (granted === 'write') writable.push(platform);
    }

    return { level, staff: false, joinedAt, subscriptionActive: await this.anyActive(writable) };
  }

  private async anyActive(ids: Types.ObjectId[]): Promise<boolean> {
    if (!ids.length) return false;
    const platforms = await this.platformModel.find({ _id: { $in: ids }, deleted: false }).select('_id createdAt').lean();
    for (const platform of platforms) {
      if (await this.platformEntitlementsService.isActive(platform)) return true;
    }
    return false;
  }
}
