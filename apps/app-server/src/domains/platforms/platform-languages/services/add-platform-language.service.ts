import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MAX_LANGUAGES_PER_PLATFORM, isSupportedLocale } from 'src/shared/constants';
import { FindLanguageByIdService } from 'src/domains/metadata/languages/services';
import { PlatformLanguage, PlatformLanguageDocument } from '../schemas/platform-language.schema';

@Injectable()
export class AddPlatformLanguageService {
  constructor(
    @InjectModel(PlatformLanguage.name) private readonly model: Model<PlatformLanguageDocument>,
    private readonly findLanguageByIdService: FindLanguageByIdService,
  ) {}

  async execute(input: { platform: string; language: string; isDefault?: boolean }): Promise<PlatformLanguageDocument> {
    const language = await this.findLanguageByIdService.execute(input.language);
    if (!language.active) throw new BadRequestException('هذه اللغة غير مفعّلة');
    if (!isSupportedLocale(language.code)) throw new BadRequestException('المنصّات تدعم العربية والإنجليزية فقط');

    const platform = new Types.ObjectId(input.platform);

    const count = await this.model.countDocuments({ platform, deleted: false });
    if (count >= MAX_LANGUAGES_PER_PLATFORM) {
      throw new BadRequestException('المنصّة تدعم لغتين فقط: العربية والإنجليزية');
    }

    const exists = await this.model.exists({ platform, locale: language.code, deleted: false });
    if (exists) throw new ConflictException('هذه اللغة مضافة بالفعل');

    const isDefault = input.isDefault ?? count === 0;
    if (isDefault) {
      await this.model.updateMany({ platform, deleted: false }, { $set: { isDefault: false } });
    }

    const row = await this.model.create({
      platform,
      language: language._id,
      locale: language.code,
      isDefault,
      published: isDefault,
    });
    return row.populate('language');
  }
}
