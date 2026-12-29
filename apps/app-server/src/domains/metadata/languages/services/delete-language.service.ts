import { Injectable } from '@nestjs/common';
import { LanguageDocument } from '../schemas/language.schema';
import { FindLanguageByIdService } from './find-language-by-id.service';

@Injectable()
export class DeleteLanguageService {
  constructor(private readonly findLanguageByIdService: FindLanguageByIdService) {}

  async execute(languageId: string): Promise<LanguageDocument> {
    const language = await this.findLanguageByIdService.execute(languageId);
    language.deleted = true;
    return language.save();
  }
}
