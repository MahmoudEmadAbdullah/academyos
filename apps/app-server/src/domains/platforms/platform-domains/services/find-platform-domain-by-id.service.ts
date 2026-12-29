import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';

@Injectable()
export class FindPlatformDomainByIdService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
  ) {}

  async execute(id: string, platformId: string): Promise<PlatformDomainDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('الدومين غير موجود');

    const row = await this.model.findOne({ ...query, deleted: false });
    if (!row) throw new NotFoundException('الدومين غير موجود');
    if (String(row.platform) !== String(platformId)) throw new ForbiddenException('الدومين لا ينتمي لهذه المنصة');
    return row;
  }
}
