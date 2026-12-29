import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';
import { FindPlatformLanguageByIdService } from './find-platform-language-by-id.service';

@Injectable()
export class SetDefaultPlatformLanguageService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
    private readonly findPlatformLanguageByIdService: FindPlatformLanguageByIdService,
  ) {}

  async execute(id: string, platformId: string): Promise<PlatformLanguageDocument> {
    const row = await this.findPlatformLanguageByIdService.execute(id, platformId);
    if (!row.published) throw new BadRequestException('يجب أن تكون اللغة الافتراضية منشورة');

    await this.model.updateMany(
      { platform: new Types.ObjectId(platformId), deleted: false },
      { $set: { isDefault: false } },
    );
    row.isDefault = true;
    return row.save();
  }
}
