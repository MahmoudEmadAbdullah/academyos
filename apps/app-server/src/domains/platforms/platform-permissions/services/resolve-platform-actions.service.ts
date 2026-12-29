import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { PlatformRole } from '../../platform-roles/schemas/platform-role.schema';
import { FindUserPlatformPermissionService } from './find-user-platform-permission.service';
import { mergeScopeCourses, StaffScope } from 'src/shared/utils/staff-scope.util';
import { PlatformAction, PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

export interface ResolvedPlatformAccess {
  permissionId: string;
  roleId: string;
  roleKey: PlatformRoleKey | null;
  roleTitle: string;
  isOwner: boolean;
  actions: PlatformAction[];
  scope: StaffScope;
}

@Injectable()
export class ResolvePlatformActionsService {
  constructor(
    private readonly findUserPlatformPermissionService: FindUserPlatformPermissionService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(userId: string, platformId: string): Promise<ResolvedPlatformAccess> {
    const permission = await this.findUserPlatformPermissionService.execute(userId, platformId);

    if (!permission || permission.status !== PlatformPermissionStatus.ACCEPTED) {
      throw new ForbiddenException('لا تملك صلاحية على هذه المنصة');
    }

    const role = permission.role as unknown as PlatformRole & { _id: unknown };
    if (!role || role.deleted) {
      throw new ForbiddenException('دورك في هذه المنصة لم يعد موجودًا');
    }

    const isOwner = role.key === PlatformRoleKey.OWNER;

    return {
      permissionId: String(permission._id),
      roleId: String(role._id),
      roleKey: role.key,
      roleTitle: role.title,
      isOwner,
      actions: isOwner ? Object.values(PlatformAction) : role.actions,
      scope: isOwner ? null : await this.scopeOf(platformId, permission.courseScope ?? null),
    };
  }

  private async scopeOf(
    platformId: string,
    courseScope: { instructor: Types.ObjectId | null; courses: Types.ObjectId[] } | null,
  ): Promise<StaffScope> {
    if (!courseScope) return null;
    const platform = new Types.ObjectId(platformId);
    const assigned = courseScope.instructor
      ? await this.connection
          .collection('courses')
          .find({ platform, instructors: courseScope.instructor, deleted: false }, { projection: { _id: 1 } })
          .toArray()
      : [];
    const explicit = courseScope.courses?.length
      ? await this.connection
          .collection('courses')
          .find({ platform, _id: { $in: courseScope.courses }, deleted: false }, { projection: { _id: 1 } })
          .toArray()
      : [];
    return { courseIds: mergeScopeCourses(assigned.map((row) => row._id), explicit.map((row) => row._id)) };
  }
}
