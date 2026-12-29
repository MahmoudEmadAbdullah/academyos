import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { FindUserPlatformPermissionService } from './find-user-platform-permission.service';
import { PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class RemoveMemberService {
  constructor(private readonly findUserPlatformPermissionService: FindUserPlatformPermissionService) {}

  async execute(platformId: string, userId: string): Promise<PlatformPermissionDocument> {
    const permission = await this.findUserPlatformPermissionService.execute(userId, platformId);
    if (!permission) throw new NotFoundException('العضو غير موجود في هذه المنصة');

    if ((permission.role as any)?.key === PlatformRoleKey.OWNER) {
      throw new ForbiddenException('لا يمكن إزالة المالك');
    }

    permission.status = PlatformPermissionStatus.REMOVED;
    permission.deleted = true;
    return permission.save();
  }
}
