import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Language, LanguageDocument } from '../schemas/language.schema';

@Injectable()
export class FindLanguageByCodeService {
  constructor(
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
  ) {}

  async execute(code: string): Promise<LanguageDocument> {
    const language = await this.languageModel.findOne({ code: code.toLowerCase(), deleted: false });
    if (!language) throw new NotFoundException('اللغة غير موجودة');
    return language;
  }
}
