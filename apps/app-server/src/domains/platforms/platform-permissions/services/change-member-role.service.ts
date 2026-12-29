import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { FindPlatformRoleByIdService } from '../../platform-roles/services';
import { PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { FindUserPlatformPermissionService } from './find-user-platform-permission.service';
import { PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class ChangeMemberRoleService {
  constructor(
    private readonly findUserPlatformPermissionService: FindUserPlatformPermissionService,
    private readonly findPlatformRoleByIdService: FindPlatformRoleByIdService,
  ) {}

  async execute(input: { platform: string; user: string; role: string }): Promise<PlatformPermissionDocument> {
    const permission = await this.findUserPlatformPermissionService.execute(input.user, input.platform);
    if (!permission) throw new NotFoundException('العضو غير موجود في هذه المنصة');

    const currentKey = (permission.role as any)?.key;
    if (currentKey === PlatformRoleKey.OWNER) {
      throw new ForbiddenException('لا يمكن تغيير دور المالك');
    }

    const role = await this.findPlatformRoleByIdService.execute(input.role);
    if (role.key === PlatformRoleKey.OWNER) throw new ForbiddenException('لا يمكن إسناد دور المالك');
    if (role.platform && String(role.platform) !== input.platform) {
      throw new ForbiddenException('هذا الدور لا ينتمي لهذه المنصة');
    }

    permission.role = role._id as Types.ObjectId;
    return permission.save();
  }
}
