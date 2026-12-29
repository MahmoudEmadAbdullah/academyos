import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformLegalPage, PlatformLegalPageDocument } from '../schemas/platform-legal-page.schema';
import { PLATFORM_LEGAL_KEYS, PlatformLegalKey } from '@academyos/constants';

@Injectable()
export class FindPlatformLegalPagesService {
  constructor(@InjectModel(PlatformLegalPage.name) private readonly model: Model<PlatformLegalPageDocument>) {}

  async all(platformId: string): Promise<{ key: PlatformLegalKey; page: PlatformLegalPageDocument | null }[]> {
    const rows = await this.model.find({ platform: new Types.ObjectId(platformId) }).populate('updatedBy', 'name');
    return PLATFORM_LEGAL_KEYS.map((key) => ({ key, page: rows.find((row) => row.key === key) ?? null }));
  }

  one(platformId: string, key: PlatformLegalKey): Promise<PlatformLegalPageDocument | null> {
    return this.model.findOne({ platform: new Types.ObjectId(platformId), key }).populate('updatedBy', 'name');
  }

  published(platformId: string, key: PlatformLegalKey) {
    return this.model.findOne({ platform: new Types.ObjectId(platformId), key, published: true }).lean<PlatformLegalPage>();
  }

  async links(platformId: string): Promise<{ key: PlatformLegalKey; title: string }[]> {
    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), published: true }, { key: 1, title: 1 })
      .lean<Pick<PlatformLegalPage, 'key' | 'title'>[]>();
    return PLATFORM_LEGAL_KEYS.flatMap((key) => rows.filter((row) => row.key === key).map((row) => ({ key, title: row.title })));
  }
}
