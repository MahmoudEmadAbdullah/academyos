import { ForbiddenException, Injectable } from '@nestjs/common';
import { ResolvePlatformActionsService, ResolvedPlatformAccess } from './resolve-platform-actions.service';
import { PlatformAction } from '@academyos/enums';

@Injectable()
export class HasPlatformActionService {
  constructor(private readonly resolvePlatformActionsService: ResolvePlatformActionsService) {}

  async execute(userId: string, platformId: string, required: PlatformAction[]): Promise<ResolvedPlatformAccess> {
    return this.check(await this.resolve(userId, platformId), required);
  }

  resolve(userId: string, platformId: string): Promise<ResolvedPlatformAccess> {
    return this.resolvePlatformActionsService.execute(userId, platformId);
  }

  check(access: ResolvedPlatformAccess, required: PlatformAction[]): ResolvedPlatformAccess {
    if (access.isOwner || !required.length) return access;

    if (!required.some((action) => access.actions.includes(action))) {
      throw new ForbiddenException(`ليس لديك الصلاحية المطلوبة: ${required.join(' أو ')}`);
    }

    return access;
  }
}
