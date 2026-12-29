import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Language, LanguageDocument } from '../schemas/language.schema';

@Injectable()
export class FindLanguageByIdService {
  constructor(
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
  ) {}

  async execute(languageId: string): Promise<LanguageDocument> {
    const query = resolveIdQuery(languageId);
    if (!query) throw new NotFoundException('اللغة غير موجودة');

    const language = await this.languageModel.findOne({ ...query, deleted: false });
    if (!language) throw new NotFoundException('اللغة غير موجودة');
    return language;
  }
}
