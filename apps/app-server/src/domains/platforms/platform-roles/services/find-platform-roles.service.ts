import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';

@Injectable()
export class FindPlatformRolesService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
  ) {}

  execute(platformId: string): Promise<PlatformRoleDocument[]> {
    return this.roleModel
      .find({
        deleted: false,
        $or: [{ system: true }, { platform: new Types.ObjectId(platformId) }],
      })
      .sort({ system: -1, createdAt: 1 })
      .exec();
  }
}
