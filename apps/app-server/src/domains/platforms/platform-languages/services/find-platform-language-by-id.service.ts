import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';

@Injectable()
export class FindPlatformLanguageByIdService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
  ) {}

  async execute(id: string, platformId: string): Promise<PlatformLanguageDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('اللغة غير موجودة في المنصة');

    const row = await this.model.findOne({ ...query, deleted: false }).populate('language');
    if (!row) throw new NotFoundException('اللغة غير موجودة في المنصة');
    if (String(row.platform) !== String(platformId)) throw new ForbiddenException('اللغة لا تنتمي لهذه المنصة');
    return row;
  }
}
