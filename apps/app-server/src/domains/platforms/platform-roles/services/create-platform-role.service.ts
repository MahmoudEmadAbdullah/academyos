import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformRole, PlatformRoleDocument } from '../schemas/platform-role.schema';
import { CreatePlatformRoleDto } from '../dto/create-platform-role.dto';
import { ValidatePlatformActionsService } from './validate-platform-actions.service';
import { PLATFORM_ACTIONS_VERSION } from 'src/shared/constants';

@Injectable()
export class CreatePlatformRoleService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
    private readonly validatePlatformActionsService: ValidatePlatformActionsService,
  ) {}

  async execute(data: CreatePlatformRoleDto): Promise<PlatformRoleDocument> {
    const platform = new Types.ObjectId(data.platform);
    const title = data.title.trim();

    const exists = await this.roleModel.exists({ platform, title, deleted: false });
    if (exists) throw new ConflictException('يوجد دور بنفس الاسم في هذه المنصة');

    return this.roleModel.create({
      platform,
      key: null,
      system: false,
      title,
      description: data.description ?? '',
      actions: this.validatePlatformActionsService.execute(data.actions ?? []),
      actionsVersion: PLATFORM_ACTIONS_VERSION,
    });
  }
}
