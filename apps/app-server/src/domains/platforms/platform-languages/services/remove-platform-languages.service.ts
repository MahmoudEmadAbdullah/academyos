import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';

@Injectable()
export class RemovePlatformLanguagesService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
  ) {}

  async execute(platformId: string | Types.ObjectId): Promise<number> {
    const result = await this.model.updateMany(
      { platform: new Types.ObjectId(String(platformId)), deleted: false },
      { $set: { deleted: true } },
    );
    return result.modifiedCount;
  }
}
