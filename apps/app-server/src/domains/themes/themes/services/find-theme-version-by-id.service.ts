import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { ThemeVersion, ThemeVersionDocument } from '../schemas/theme-version.schema';

@Injectable()
export class FindThemeVersionByIdService {
  constructor(
    @InjectModel(ThemeVersion.name) private readonly versionModel: Model<ThemeVersionDocument>,
  ) {}

  async execute(versionId: string): Promise<ThemeVersionDocument> {
    const query = resolveIdQuery(versionId);
    if (!query) throw new NotFoundException('نسخة القالب غير موجودة');

    const version = await this.versionModel.findOne(query);
    if (!version) throw new NotFoundException('نسخة القالب غير موجودة');
    return version;
  }
}
