import { ForbiddenException, Injectable } from '@nestjs/common';
import { PlatformRoleDocument } from '../schemas/platform-role.schema';
import { FindPlatformRoleByIdService } from './find-platform-role-by-id.service';

@Injectable()
export class DeletePlatformRoleService {
  constructor(private readonly findPlatformRoleByIdService: FindPlatformRoleByIdService) {}

  async execute(roleId: string): Promise<PlatformRoleDocument> {
    const role = await this.findPlatformRoleByIdService.execute(roleId);
    if (role.system) throw new ForbiddenException('الأدوار النظامية لا تُحذف');

    role.deleted = true;
    return role.save();
  }
}
