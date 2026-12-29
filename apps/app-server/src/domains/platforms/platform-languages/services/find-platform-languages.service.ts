import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';

@Injectable()
export class FindPlatformLanguagesService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
  ) {}

  execute(platformId: string, options?: { publishedOnly?: boolean }): Promise<PlatformLanguageDocument[]> {
    return this.model
      .find({
        platform: new Types.ObjectId(platformId),
        deleted: false,
        ...(options?.publishedOnly ? { published: true } : {}),
      })
      .populate('language')
      .sort({ isDefault: -1, createdAt: 1 })
      .exec();
  }
}
