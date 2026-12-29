import { Injectable } from '@nestjs/common';
import { LanguageDocument } from '../schemas/language.schema';
import { UpdateLanguageDto } from '../dto/update-language.dto';
import { FindLanguageByIdService } from './find-language-by-id.service';

@Injectable()
export class UpdateLanguageService {
  constructor(private readonly findLanguageByIdService: FindLanguageByIdService) {}

  async execute(languageId: string, data: UpdateLanguageDto): Promise<LanguageDocument> {
    const language = await this.findLanguageByIdService.execute(languageId);
    Object.assign(language, data);
    return language.save();
  }
}
