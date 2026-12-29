import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SubdomainHelperService } from 'src/shared/helpers/services';
import { Platform, PlatformDocument } from '../schemas/platform.schema';
import { SUBDOMAIN_CHANGE_COOLDOWN_DAYS } from '@academyos/constants';

@Injectable()
export class CheckSubdomainAvailabilityService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly subdomainHelper: SubdomainHelperService,
  ) {}

  async execute(raw: string, options?: { exceptPlatformId?: string }): Promise<string> {
    const subdomain = this.subdomainHelper.normalize(raw);

    const except = options?.exceptPlatformId ? { _id: { $ne: new Types.ObjectId(options.exceptPlatformId) } } : {};

    const taken = await this.platformModel.exists({ subdomain, deleted: false, ...except });
    if (taken) throw new ConflictException('هذا الاسم مستخدم بالفعل');

    const releasedAfter = new Date(Date.now() - SUBDOMAIN_CHANGE_COOLDOWN_DAYS * 86_400_000);
    const held = await this.platformModel.exists({
      previousSubdomains: { $elemMatch: { subdomain, releasedAt: { $gt: releasedAfter } } },
      ...except,
    });
    if (held) throw new ConflictException('هذا الاسم محجوز مؤقتًا — كان مستخدمًا مؤخرًا');

    return subdomain;
  }

  async isAvailable(raw: string): Promise<boolean> {
    try {
      await this.execute(raw);
      return true;
    } catch {
      return false;
    }
  }
}
