import { ForbiddenException, Injectable } from '@nestjs/common';
import { PlatformRoleDocument } from '../schemas/platform-role.schema';
import { UpdatePlatformRoleDto } from '../dto/update-platform-role.dto';
import { FindPlatformRoleByIdService } from './find-platform-role-by-id.service';
import { ValidatePlatformActionsService } from './validate-platform-actions.service';
import { PLATFORM_ACTIONS_VERSION } from 'src/shared/constants';

@Injectable()
export class UpdatePlatformRoleService {
  constructor(
    private readonly findPlatformRoleByIdService: FindPlatformRoleByIdService,
    private readonly validatePlatformActionsService: ValidatePlatformActionsService,
  ) {}

  async execute(roleId: string, data: UpdatePlatformRoleDto): Promise<PlatformRoleDocument> {
    const role = await this.findPlatformRoleByIdService.execute(roleId);
    if (role.system) throw new ForbiddenException('الأدوار النظامية لا تُعدَّل');

    if (data.title !== undefined) role.title = data.title.trim();
    if (data.description !== undefined) role.description = data.description;
    if (data.actions !== undefined) {
      role.actions = this.validatePlatformActionsService.execute(data.actions);
      role.actionsVersion = PLATFORM_ACTIONS_VERSION;
    }

    return role.save();
  }
}
