import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MAX_PLATFORM_ROLES, PLATFORM_ACTIONS_VERSION } from 'src/shared/constants';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { PlatformRole, PlatformRoleDocument } from '../../platform-roles/schemas/platform-role.schema';
import { ValidatePlatformActionsService } from '../../platform-roles/services';
import { TeamActor, assertCanGrant } from '../utils/team-rules.util';

export interface SaveTeamRoleInput {
  role?: string | null;
  title: string;
  description?: string | null;
  actions: string[];
}

@Injectable()
export class SaveTeamRoleService {
  constructor(
    @InjectModel(PlatformRole.name) private readonly roleModel: Model<PlatformRoleDocument>,
    private readonly validatePlatformActionsService: ValidatePlatformActionsService,
  ) {}

  async execute(platformId: string, actor: TeamActor, input: SaveTeamRoleInput): Promise<PlatformRoleDocument> {
    const platform = new Types.ObjectId(platformId);
    const title = input.title.trim();
    if (!title) throw new BadRequestException('اسم الدور مطلوب');

    const actions = this.validatePlatformActionsService.execute(input.actions ?? []);
    if (!actions.length) throw new BadRequestException('يجب أن يتضمّن الدور صلاحية واحدة على الأقل');
    assertCanGrant(actor, actions);

    const existing = input.role ? await this.findOwn(platform, input.role) : null;

    if (existing) {
      if (String(existing._id) === actor.roleId) {
        throw new ForbiddenException({ code: 'OWN_ROLE', message: 'لا يمكنك تعديل الدور المُسنَد إليك' });
      }
      assertCanGrant(actor, existing.actions);
    } else {
      const count = await this.roleModel.countDocuments({ platform, deleted: false });
      if (count >= MAX_PLATFORM_ROLES) {
        throw new BadRequestException(`الحدّ الأقصى ${MAX_PLATFORM_ROLES} دورًا للمنصّة`);
      }
    }

    const duplicate = await this.roleModel.exists({
      platform,
      title,
      deleted: false,
      ...(existing ? { _id: { $ne: existing._id } } : {}),
    });
    if (duplicate) throw new ConflictException('يوجد دور آخر بهذا الاسم');

    const data = { title, description: (input.description ?? '').trim(), actions, actionsVersion: PLATFORM_ACTIONS_VERSION };
    const before = new Set<string>(existing?.actions ?? []);
    const after = new Set<string>(actions);
    noteAudit({
      subject: title,
      changes: [
        ...existing ? [{ field: 'title', before: existing.title, after: title }] : [],
        ...[...after].filter((action) => !before.has(action)).map((action) => ({ field: 'permission', before: null, after: action })),
        ...[...before].filter((action) => !after.has(action)).map((action) => ({ field: 'permission', before: action, after: null })),
      ],
    });
    if (existing) {
      existing.set(data);
      return existing.save();
    }
    return this.roleModel.create({ platform, key: null, system: false, ...data });
  }

  private async findOwn(platform: Types.ObjectId, roleId: string): Promise<PlatformRoleDocument> {
    const role = Types.ObjectId.isValid(roleId)
      ? await this.roleModel.findOne({ _id: new Types.ObjectId(roleId), platform, system: false, deleted: false })
      : null;
    if (!role) throw new NotFoundException('الدور غير موجود');
    return role;
  }
}
