import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';

@Injectable()
export class FindDefaultPlatformLanguageService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
  ) {}

  async execute(platformId: string): Promise<PlatformLanguageDocument> {
    const row = await this.model
      .findOne({ platform: new Types.ObjectId(platformId), isDefault: true, deleted: false })
      .populate('language');
    if (!row) throw new NotFoundException('المنصة ليس لها لغة افتراضية');
    return row;
  }
}
