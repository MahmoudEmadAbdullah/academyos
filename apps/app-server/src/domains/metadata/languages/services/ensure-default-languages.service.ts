import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_LANGUAGES } from 'src/shared/constants';
import { Language, LanguageDocument } from '../schemas/language.schema';

@Injectable()
export class EnsureDefaultLanguagesService {
  private readonly logger = new Logger(EnsureDefaultLanguagesService.name);

  constructor(
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
  ) {}

  async execute(): Promise<void> {
    for (const language of DEFAULT_LANGUAGES) {
      const exists = await this.languageModel.exists({ code: language.code, deleted: false });
      if (exists) continue;

      await this.languageModel.create(language);
      this.logger.log(`✅ language "${language.code}" created`);
    }
  }
}
