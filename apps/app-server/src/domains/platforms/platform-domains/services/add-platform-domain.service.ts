import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomBytes } from 'crypto';
import { MAX_DOMAINS_PER_PLATFORM } from 'src/shared/constants';
import { DomainHelperService } from 'src/shared/helpers/services';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class AddPlatformDomainService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
    private readonly domainHelper: DomainHelperService,
  ) {}

  async execute(platformId: string, rawDomain: string): Promise<PlatformDomainDocument> {
    const domain = this.domainHelper.normalize(rawDomain);
    const platform = new Types.ObjectId(platformId);

    const existing = await this.model.findOne({ domain, deleted: false });
    if (existing) {
      if (existing.verified) throw new ConflictException('هذا الدومين مستخدم بالفعل');
      if (String(existing.platform) === platformId) return existing;
      throw new ConflictException('هذا الدومين قيد التحقق من منصة أخرى');
    }

    const count = await this.model.countDocuments({ platform, deleted: false });
    if (count >= MAX_DOMAINS_PER_PLATFORM) {
      throw new BadRequestException(`الحدّ الأقصى ${MAX_DOMAINS_PER_PLATFORM} نطاقات للمنصّة`);
    }

    return this.model.create({
      platform,
      domain,
      verificationCode: `academyos-verify-${randomBytes(16).toString('hex')}`,
    });
  }
}
