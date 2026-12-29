import { Injectable } from '@nestjs/common';
import { DEFAULT_PLATFORM_LOCALE } from 'src/shared/constants';
import { FindLanguageByCodeService } from 'src/domains/metadata/languages/services';
import { PlatformLanguageDocument } from '../schemas/platform-language.schema';
import { AddPlatformLanguageService } from './add-platform-language.service';

@Injectable()
export class InitPlatformLanguagesService {
  constructor(
    private readonly findLanguageByCodeService: FindLanguageByCodeService,
    private readonly addPlatformLanguageService: AddPlatformLanguageService,
  ) {}

  async execute(platformId: string, locale = DEFAULT_PLATFORM_LOCALE): Promise<PlatformLanguageDocument> {
    const language = await this.findLanguageByCodeService.execute(locale);
    return this.addPlatformLanguageService.execute({
      platform: platformId,
      language: String(language._id),
      isDefault: true,
    });
  }
}
