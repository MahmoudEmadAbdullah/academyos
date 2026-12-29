import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from '../../platform-permissions/schemas/platform-permission.schema';
import { PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { FindPlatformRolesService } from '../../platform-roles/services';

export interface TeamRole {
  role: PlatformRoleDocument;
  members: number;
}

@Injectable()
export class FindTeamRolesService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    private readonly findPlatformRolesService: FindPlatformRolesService,
  ) {}

  async execute(platformId: string): Promise<TeamRole[]> {
    const [roles, counts] = await Promise.all([
      this.findPlatformRolesService.execute(platformId),
      this.permissionModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { platform: new Types.ObjectId(platformId), deleted: false } },
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
    ]);

    const membersOf = new Map(counts.map((row) => [String(row._id), row.count] as const));
    return roles.map((role) => ({ role, members: membersOf.get(String(role._id)) ?? 0 }));
  }
}
